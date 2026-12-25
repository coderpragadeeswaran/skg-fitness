/* Friends: one asks, the other says yes. Only friends can have a streak, and a streak is always between two people.
   A streak is a picture (your own, or one of the app's photos) with what you did today, sent to the friends you tick.

   Own pictures: they lie in the database, not behind a web address, so there is no link that somebody could guess or pass on.
   `picture` gives one only to the person who sent it and to the person who got it. After 24 hours `fade` deletes it. */
import { internalMutationGeneric as internalMutation, makeFunctionReference, mutationGeneric as mutation, queryGeneric as query, type DocumentByName } from 'convex/server';
import { v } from 'convex/values';
import { here, phoneOf } from './phones';
import { activity, type Model, type Read, type Write } from './schema';
import { dayAt, overdue, sent, type Streak } from './streak';
import { cleanText } from './words';

type Pair = DocumentByName<Model, 'friends'>;
export const KEPT = 24 * 60 * 60_000;
const MOST = 100; // friends of one phone
const BIG = 400_000; // letters of a picture, about 300 KB
const mine = { key: v.string(), phone: v.string() }; // phone = the public id of the other one
const NEW: Streak = { days: 0, last: '', one: [], two: [] };

async function pairOf(ctx: Read, a: string, b: string) {
  const find = (one: string, two: string) => ctx.db.query('friends').withIndex('by_one', (q) => q.eq('one', one).eq('two', two)).unique();
  return (await find(a, b)) ?? (await find(b, a));
}
async function pairsOf(ctx: Read, key: string) {
  const asked = await ctx.db.query('friends').withIndex('by_one', (q) => q.eq('one', key)).take(MOST);
  const got = await ctx.db.query('friends').withIndex('by_two', (q) => q.eq('two', key)).take(MOST);
  return [...asked, ...got];
}
async function other(ctx: Read, key: string, phone: string) {
  const id = ctx.db.normalizeId('phones', phone);
  const row = id && (await ctx.db.get(id));
  return row && row.key !== key ? row : null;
}
/** True when one of the two blocked the other. Then there are no requests and no invites. */
export const blocked = async (ctx: Read, a: string, b: string) => (await pairOf(ctx, a, b))?.state === 'blocked';
/** Everybody this phone has nothing to do with any more. */
export const blockedBy = async (ctx: Read, key: string) => new Set((await pairsOf(ctx, key)).filter((p) => p.state === 'blocked').map((p) => (p.one === key ? p.two : p.one)));

/** "Be friends?" If the other one asked already, this is the yes. */
export const add = mutation({
  args: { ...mine, name: v.string() },
  handler: async (ctx: Write, { key, name, phone }) => {
    await here(ctx, key, name);
    const them = await other(ctx, key, phone);
    if (!them) return;
    const pair = await pairOf(ctx, key, them.key);
    if (pair?.state === 'asked' && pair.two === key) return ctx.db.patch(pair._id, { state: 'yes', at: Date.now() });
    if (!pair && (await pairsOf(ctx, key)).length < MOST) await ctx.db.insert('friends', { one: key, two: them.key, state: 'asked', by: key, at: Date.now(), streak: NEW });
  },
});
/** No to a request, a request taken back, or not friends any more. The number is gone too. */
export const remove = mutation({
  args: mine,
  handler: async (ctx: Write, { key, phone }) => {
    const them = await other(ctx, key, phone);
    const pair = them && (await pairOf(ctx, key, them.key));
    if (!pair || (pair.state === 'blocked' && pair.by !== key)) return;
    await ctx.db.delete(pair._id);
    await clear(ctx, pair);
  },
});
export const block = mutation({
  args: mine,
  handler: async (ctx: Write, { key, phone }) => {
    const them = await other(ctx, key, phone);
    if (!them) return;
    const pair = await pairOf(ctx, key, them.key);
    const now = { state: 'blocked' as const, by: key, at: Date.now(), streak: NEW };
    if (!pair) return void (await ctx.db.insert('friends', { one: key, two: them.key, ...now }));
    if (pair.state === 'blocked') return;
    await ctx.db.patch(pair._id, now);
    await clear(ctx, pair);
  },
});
/** What the two sent each other goes away. */
async function clear(ctx: Write, { one, two }: Pair) {
  for (const [from, to] of [[one, two], [two, one]])
    for (const s of await ctx.db.query('sends').withIndex('by_to', (q) => q.eq('to', to).eq('from', from)).take(10)) await ctx.db.delete(s._id);
}

/** One picture to everybody who is ticked. The number of each pair counts for itself. */
export const send = mutation({
  args: { key: v.string(), name: v.string(), phones: v.array(v.string()), scene: v.string(), picture: v.optional(v.string()), did: v.string(), minutes: v.number(), zone: v.number() },
  handler: async (ctx: Write, { key, name, phones, scene, picture, did, minutes, zone }) => {
    if (picture && (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(picture) || picture.length > BIG)) throw new Error('Not a picture');
    await here(ctx, key, name, zone);
    const now = Date.now();
    const day = dayAt(now, zone);
    const file = picture ? await ctx.db.insert('pictures', { data: picture }) : undefined;
    const rows = [];
    for (const phone of new Set(phones.slice(0, MOST))) {
      const them = await other(ctx, key, phone);
      const pair = them && (await pairOf(ctx, key, them.key));
      if (!them || pair?.state !== 'yes') continue;
      // one a day for each friend: a second one takes the place of the first
      for (const s of await ctx.db.query('sends').withIndex('by_to', (q) => q.eq('to', them.key).eq('from', key)).take(10)) await ctx.db.delete(s._id);
      rows.push(await ctx.db.insert('sends', { from: key, to: them.key, at: now, scene: /^[a-z0-9-]{1,24}$/.test(scene) ? scene : '', picture: file, did: cleanText(did).slice(0, 40), minutes: Math.max(0, Math.min(999, Math.round(minutes))), seen: false }));
      await ctx.db.patch(pair._id, { streak: sent(pair.streak, pair.one === key ? 'one' : 'two', day) });
    }
    await ctx.scheduler.runAfter(KEPT, makeFunctionReference<'mutation'>('friends:fade'), { rows, picture: file });
    return rows.length;
  },
});
/** Runs by itself 24 hours after a picture was sent, and deletes it for real. No phone can call this. */
export const fade = internalMutation({
  args: { rows: v.array(v.id('sends')), picture: v.optional(v.id('pictures')) },
  handler: async (ctx: Write, { rows, picture }) => {
    for (const id of rows) if (await ctx.db.get(id)) await ctx.db.delete(id);
    if (picture && (await ctx.db.get(picture))) await ctx.db.delete(picture);
  },
});
export const seen = mutation({
  args: { key: v.string(), id: v.id('sends') },
  handler: async (ctx: Write, { key, id }) => {
    const s = await ctx.db.get(id);
    if (s?.to === key) await ctx.db.patch(id, { seen: true });
  },
});
/** The picture itself, only for the two people it is between. */
export const picture = query({
  args: { key: v.string(), id: v.string() },
  handler: async (ctx: Read, { key, id }) => {
    const row = ctx.db.normalizeId('sends', id);
    const s = row && (await ctx.db.get(row));
    if (!s?.picture || (s.to !== key && s.from !== key) || Date.now() - s.at > KEPT) return null;
    return (await ctx.db.get(s.picture))?.data ?? null;
  },
});

const CHEER = 15_000; // ms between two cheers of the same person
/** This phone is in a workout, or it ended (seconds 0). Friends see it and can cheer. */
export const moving = mutation({
  args: { key: v.string(), activity, seconds: v.number() },
  handler: async (ctx: Write, { key, activity, seconds }) => {
    const me = await phoneOf(ctx, key);
    if (me) await ctx.db.patch(me._id, { moving: seconds > 0 ? { until: Date.now() + Math.min(seconds, 700) * 1000, activity } : undefined });
  },
});
/** Not words, only the number of a line the app knows. So a cheer is always a kind one. */
export const cheer = mutation({
  args: { ...mine, line: v.number() },
  handler: async (ctx: Write, { key, phone, line }) => {
    const them = await other(ctx, key, phone);
    const pair = them && (await pairOf(ctx, key, them.key));
    if (pair?.state !== 'yes' || !them?.moving || them.moving.until < Date.now()) return;
    const field = pair.one === key ? 'cheerOne' : 'cheerTwo';
    if (Date.now() - (pair[field]?.at ?? 0) >= CHEER) await ctx.db.patch(pair._id, { [field]: { at: Date.now(), line } });
  },
});

/** For the inbox: friends, requests, their numbers, and what came today. */
export async function friendsOf(ctx: Read, key: string) {
  const now = Date.now();
  const me = await phoneOf(ctx, key);
  const list = [];
  for (const p of await pairsOf(ctx, key)) {
    const first = p.one === key;
    if (p.state === 'blocked' && p.by !== key) continue; // they do not have to know
    const them = await phoneOf(ctx, first ? p.two : p.one);
    if (!them) continue;
    const [today, theirDay] = [dayAt(now, me?.zone), dayAt(now, them.zone)];
    const [got] = await ctx.db.query('sends').withIndex('by_to', (q) => q.eq('to', key).eq('from', them.key)).order('desc').take(1);
    const s = p.streak;
    list.push({
      phone: them._id as string,
      name: them.name,
      seen: them.seen,
      state: p.state === 'asked' ? (first ? ('waiting' as const) : ('asks' as const)) : p.state,
      days: s.days,
      sent: s[first ? 'one' : 'two'].includes(today),
      got: s[first ? 'two' : 'one'].includes(today),
      sleeps: overdue(s, today, theirDay),
      moving: p.state === 'yes' && them.moving && them.moving.until > now ? them.moving : null,
      cheer: (first ? p.cheerTwo : p.cheerOne) ?? null,
      send: got && now - got.at < KEPT ? { id: got._id as string, at: got.at, scene: got.scene, own: !!got.picture, did: got.did, minutes: got.minutes, seen: got.seen } : null,
    });
  }
  return list;
}
