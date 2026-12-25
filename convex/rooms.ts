/* Rooms: a link with five letters. People meet in it, agree on something (meeting.ts), and get the same start time,
   so all phones run the same seconds. */
import { mutationGeneric as mutation, queryGeneric as query, type DocumentByName } from 'convex/server';
import { v } from 'convex/values';
import * as rules from './meeting';
import { blockedBy } from './pairs';
import { here } from './phones';
import { pick, type Model, type Read, type Write } from './schema';
import { cleanName, newCode } from './words';

type Room = DocumentByName<Model, 'meetings'>;
type Person = DocumentByName<Model, 'guests'>;
const LEAD = 3000; // ms until the first second when somebody is missing: three, two, one, and they can still hop in
const SOON = 800; // everybody is there: the five seconds just run to their end. At least this long, so that every phone has heard about it
export const LINES = 3; // so many ready sentences for somebody who stopped (src/ui/Duo.tsx)
export const QUIET = 25_000; // ms without a sign: this phone is away
export const MOST = 20; // people in one room
const asked = { code: v.string(), key: v.string() };

export const roomOf = (ctx: Read, code: string) => ctx.db.query('meetings').withIndex('by_code', (q) => q.eq('code', code.toUpperCase())).unique();
const everybody = (ctx: Read, room: Room) => ctx.db.query('guests').withIndex('by_room', (q) => q.eq('room', room._id)).take(200);
/** Those who are really there now. */
const present = (all: Person[]) => all.filter((p) => p.here && Date.now() - p.seen < QUIET);
/** The workout of this room is running or just ended. */
const running = (r: Room) => r.startsAt !== null && Date.now() < r.startsAt + r.minutes * 60_000 + (r.pauses?.length ?? 0) * rules.STOP;

export async function makeRoom(ctx: Write, minutes: number, lead: string | null = null, first: rules.Activity | null = null) {
  if (!rules.rightLength(minutes)) throw new Error('No workout with this length');
  let code = '';
  do code = newCode();
  while (await roomOf(ctx, code));
  await ctx.db.insert('meetings', { code, minutes, startsAt: null, round: 0, activity: first, own: false, news: null, lead, asked: false, countTo: null });
  return code;
}

/** Runs a rule of the meeting and writes down what it changed. */
async function meet(ctx: Write, code: string, key: string, rule: (room: Room, all: Person[], me: Person) => void) {
  const room = await roomOf(ctx, code);
  if (!room || running(room)) return;
  const all = present(await everybody(ctx, room));
  const me = all.find((p) => p.key === key);
  if (!me) return;
  rule(room, all, me);
  await save(ctx, room, all);
}
/** Writes it down, and starts when everybody said yes or the five seconds are over. */
async function save(ctx: Write, room: Room, all: Person[]) {
  const now = Date.now();
  const start = rules.canStart(room, all, now);
  const startsAt = all.every((p) => p.ready) ? Math.max(now + SOON, room.countTo ?? 0) : now + LEAD;
  for (const p of all)
    await ctx.db.patch(p._id, { pick: p.pick, was: p.was, changedIn: p.changedIn, stays: p.stays, ready: p.ready, ...(start ? { done: false, resting: false, offer: undefined, gift: undefined, heard: undefined, moved: p.moved || p.ready } : {}) });
  const { minutes, round, activity, own, news, asked, countTo } = room;
  await ctx.db.patch(room._id, { minutes, round, activity, own, news, asked, countTo, startsAt: start ? startsAt : room.startsAt, ...(start ? { pauses: [] } : {}) });
}

export const create = mutation({
  args: { minutes: v.number() },
  handler: (ctx: Write, { minutes }) => makeRoom(ctx, minutes),
});

export const join = mutation({
  args: { ...asked, name: v.string() },
  handler: async (ctx: Write, { code, key, name }) => {
    const room = await roomOf(ctx, code);
    if (!room) return; // the view says that there is no such room
    const phone = await here(ctx, key, name);
    const all = await everybody(ctx, room);
    // the last workout is over: everybody starts from the beginning
    if (room.startsAt && !running(room)) {
      const fresh = { startsAt: null, round: room.round + 1, own: false, news: null, asked: false, countTo: null, activity: room.lead ? room.activity : null };
      Object.assign(room, fresh);
      for (const p of all) Object.assign(p, { here: false, pick: null, was: null, stays: false, ready: false });
      for (const p of all) await ctx.db.patch(p._id, { here: false, pick: null, was: null, stays: false, ready: false });
      await ctx.db.patch(room._id, fresh);
    }
    const me = all.find((p) => p.key === key);
    const now = { name: cleanName(name), seen: Date.now(), here: true };
    if (me?.here && Date.now() - me.seen < QUIET) return ctx.db.patch(me._id, now); // only the name is new
    if (present(all).length >= MOST) throw new Error('This room is full');
    if (me) await ctx.db.patch(me._id, { ...now, ready: false, stays: false });
    else await ctx.db.insert('guests', { room: room._id, key, phone, ...now, pick: null, was: null, changedIn: 0, stays: false, ready: false, resting: false, done: false, doneAt: null });
    if (!running(room)) await meet(ctx, code, key, rethink);
  },
});
/** Somebody came or went: the picks are compared again. In a group the choice of the admin stays. */
const rethink = (room: Room, all: Person[]) => {
  if (room.lead) return;
  const { activity, own, news } = room;
  rules.settle(room, all);
  if (own && all.length > 1 && all.every((p) => p.pick)) room.own = true; // they still do their own
  if (room.activity === activity && room.own === own) return void (room.news = news); // nothing new
  rules.again(room, all);
};

export const leave = mutation({
  args: asked,
  handler: async (ctx: Write, { code, key }) => {
    const room = await roomOf(ctx, code);
    const me = room && (await everybody(ctx, room)).find((p) => p.key === key);
    if (!me) return;
    await ctx.db.patch(me._id, { here: false, pick: null, was: null, stays: false, ready: false });
    if (running(room)) return;
    const rest = present((await everybody(ctx, room)));
    rethink(room, rest);
    await save(ctx, room, rest);
  },
});

export const choose = mutation({
  args: { ...asked, pick, round: v.number() },
  handler: (ctx: Write, { code, key, pick, round }) => meet(ctx, code, key, (room, all, me) => rules.choose(room, all, me, pick, round)),
});
export const stay = mutation({
  args: { ...asked, round: v.number() },
  handler: (ctx: Write, { code, key, round }) => meet(ctx, code, key, (room, all, me) => rules.stay(room, all, me, round)),
});
export const ready = mutation({
  args: { ...asked, round: v.number() },
  handler: (ctx: Write, { code, key, round }) => meet(ctx, code, key, (room, all, me) => rules.ready(room, all, me, round, Date.now())),
});
/** Another length. Everybody has to say yes again. */
export const minutes = mutation({
  args: { ...asked, minutes: v.number() },
  handler: (ctx: Write, { code, key, minutes }) =>
    meet(ctx, code, key, (room, all) => {
      if (!rules.rightLength(minutes) || minutes === room.minutes || (room.lead && room.lead !== key)) return;
      room.minutes = minutes;
      rules.again(room, all);
    }),
});
/** The five seconds are over. Any phone that said yes may say so, the server looks at its own clock. */
export const go = mutation({ args: asked, handler: (ctx: Write, { code, key }) => meet(ctx, code, key, () => {}) });

/** Too late for the start, but coming in now. */
export const hop = mutation({
  args: asked,
  handler: async (ctx: Write, { code, key }) => {
    const room = await roomOf(ctx, code);
    const me = room && running(room) && (await everybody(ctx, room)).find((p) => p.key === key);
    if (me) await ctx.db.patch(me._id, { ready: true, here: true, resting: false, done: false, moved: true, seen: Date.now() });
  },
});

/** "I am still here", with or without news. */
export const tell = mutation({
  args: { ...asked, resting: v.optional(v.boolean()), done: v.optional(v.boolean()) },
  handler: async (ctx: Write, { code, key, resting, done }) => {
    const room = await roomOf(ctx, code);
    const me = room && (await ctx.db.query('guests').withIndex('by_room', (q) => q.eq('room', room._id).eq('key', key)).unique());
    if (!me) return;
    const back = me.here && Date.now() - me.seen >= QUIET; // was away for a moment
    await ctx.db.patch(me._id, { seen: Date.now(), ...(resting === undefined ? {} : { resting, heard: undefined }), ...(done ? { done, doneAt: Date.now() } : {}) });
    if (done) await ctx.db.patch(me.phone, { last: { at: Date.now(), minutes: room.minutes, activity: room.activity ?? (me.pick === 'any' || !me.pick ? 'home' : me.pick) } });
    // one was away and the others said yes meanwhile
    else if (back && !running(room)) await meet(ctx, code, key, rethink);
  },
});

/** One ready sentence to somebody who stopped, like "You okay?". Only a number is sent, so nobody can write something else. */
export const say = mutation({
  args: { ...asked, to: v.string(), line: v.number() },
  handler: async (ctx: Write, { code, key, to, line }) => {
    const room = await roomOf(ctx, code);
    if (!room || !running(room) || !Number.isInteger(line) || line < 0 || line >= LINES) return;
    const all = present(await everybody(ctx, room)).filter((p) => p.ready);
    const me = all.find((p) => p.key === key);
    const them = all.find((p) => p.phone === to);
    if (me && them && me !== them && them.resting) await ctx.db.patch(them._id, { heard: { at: Date.now(), line, from: me.phone } });
  },
});

/** Everybody you started a workout with, the newest first. A phone asks once when the app opens. */
export const met = query({
  args: { key: v.string() },
  handler: async (ctx: Read, { key }) => {
    const list = new Map<string, { id: string; name: string; room: string; at: number }>();
    const away = await blockedBy(ctx, key);
    for (const me of await ctx.db.query('guests').withIndex('by_key', (q) => q.eq('key', key)).order('desc').take(40)) {
      const room = await ctx.db.get(me.room);
      const began = (p: Person) => p.moved || p.doneAt !== null || (room!.startsAt !== null && p.ready);
      if (!room || !began(me)) continue;
      for (const p of await everybody(ctx, room)) {
        if (p.key === key || list.has(p.phone) || away.has(p.key) || !began(p)) continue;
        const phone = await ctx.db.get(p.phone);
        if (phone) list.set(p.phone, { id: p.phone, name: phone.name, room: room.code, at: Math.max(room.startsAt ?? 0, p.doneAt ?? 0) || p._creationTime });
      }
    }
    return [...list.values()].slice(0, 50);
  },
});

// ------------------------------------------------------------ small things for two who move together
/** Runs `job` when exactly two people are in the running workout, and this phone is one of them. */
async function two(ctx: Write, code: string, key: string, job: (room: Room, me: Person, friend: Person) => Promise<unknown>) {
  const room = await roomOf(ctx, code);
  if (!room?.startsAt || Date.now() > room.startsAt + room.minutes * 60_000 + 60_000) return;
  const all = (await everybody(ctx, room)).filter((p) => p.here && p.ready);
  const me = all.find((p) => p.key === key);
  if (me && all.length === 2) await job(room, me, all.find((p) => p !== me)!);
}
const BREATHS = 2; // for each person in one workout, so nobody can hold up the other one
/** "Breathe with me": one second from now both clocks stand still for ten seconds. */
export const breathe = mutation({
  args: asked,
  handler: (ctx: Write, { code, key }) =>
    two(ctx, code, key, async (room) => {
      const now = Date.now();
      const before = room.pauses ?? [];
      if (!running(room) || now < room.startsAt! || before.filter((p) => p.key === key).length >= BREATHS || before.some((p) => now < p.at + rules.STOP)) return;
      await ctx.db.patch(room._id, { pauses: [...before, { at: now + 1000, key }] });
    }),
});
/** "You pick mine": a phone says which moves would fit its person next, */
export const offer = mutation({
  args: { ...asked, block: v.number(), moves: v.array(v.string()) },
  handler: (ctx: Write, { code, key, block, moves }) => two(ctx, code, key, (_, me) => ctx.db.patch(me._id, { offer: { block, moves: moves.slice(0, 3).map((m) => m.slice(0, 24)) } })),
});
/** and the friend takes one of these, nothing else. */
export const give = mutation({
  args: { ...asked, move: v.string() },
  handler: (ctx: Write, { code, key, move }) =>
    two(ctx, code, key, async (_, me, friend) => {
      if (friend.offer?.moves.includes(move)) await ctx.db.patch(friend._id, { gift: { block: friend.offer.block, move } });
    }),
});
export const five = mutation({ args: asked, handler: (ctx: Write, { code, key }) => two(ctx, code, key, (room, me) => ctx.db.patch(me._id, { five: room.startsAt! })) });

export const view = query({
  args: asked,
  handler: async (ctx: Read, { code, key }) => {
    const room = await roomOf(ctx, code);
    if (!room) return null;
    const people = await everybody(ctx, room);
    const mine = people.find((p) => p.key === key);
    const id = (k: string | undefined) => people.find((p) => p.key === k)?.phone as string | undefined;
    // you see what the others picked only after your own pick. So "Jinx!" is real
    const open = !!mine?.pick || !!room.lead || room.startsAt !== null;
    return {
      code: room.code,
      minutes: room.minutes,
      startsAt: room.startsAt,
      round: room.round,
      activity: room.activity,
      own: room.own,
      asked: room.asked,
      countTo: room.countTo,
      news: room.news && { kind: room.news.kind, who: id(room.news.who) ?? '' },
      pauses: (room.pauses ?? []).map((p) => ({ at: p.at, mine: p.key === key })),
      lead: id(room.lead ?? undefined) ?? (room.lead ? 'admin' : ''),
      people: people
        .filter((p) => p.here)
        .map((p) => ({ id: p.phone as string, name: p.name, me: p.key === key, seen: p.seen, picked: p.pick !== null, pick: open || p.key === key ? p.pick : null, stays: p.stays, ready: p.ready, resting: p.resting, done: p.done, offer: p.offer ?? null, gift: p.key === key ? (p.gift ?? null) : null, heard: p.key === key && p.heard ? { at: p.heard.at, line: p.heard.line, name: people.find((o) => o.phone === p.heard!.from)?.name ?? '' } : null, five: p.five !== undefined && p.five === room.startsAt })),
      gone: people.filter((p) => !p.here && p.key !== key).map((p) => p.name),
      runs: people.filter((p) => p.doneAt && p.key !== key).map((p) => ({ name: p.name, at: p.doneAt! })),
    };
  },
});
