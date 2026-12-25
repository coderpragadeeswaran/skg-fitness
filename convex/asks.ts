/* "Move with me". Nobody is pulled into a workout: the other person gets a request and says yes, later, or not now.
   Also here: everything that waits for a phone (`inbox`): requests, answers, friends with their streaks, and the news of its groups. */
import { mutationGeneric as mutation, queryGeneric as query } from 'convex/server';
import { v } from 'convex/values';
import { friendsOf } from './friends';
import { pairOf, shows } from './pairs';
import { here, phoneOf } from './phones';
import { makeRoom, roomOf } from './rooms';
import type { Read, Write } from './schema';

const DAY = 86_400_000;
const PER_DAY = 12; // requests of one phone
const CALL = 15 * 60_000; // how long a "come now" of a group is shown

export const ask = mutation({
  args: { key: v.string(), name: v.string(), minutes: v.number(), post: v.optional(v.string()), phone: v.optional(v.string()) },
  handler: async (ctx: Write, { key, name, minutes, post, phone }) => {
    await here(ctx, key, name);
    let to: string | undefined;
    const postId = post && ctx.db.normalizeId('notes', post);
    const phoneId = phone && ctx.db.normalizeId('phones', phone);
    if (postId) to = (await ctx.db.get(postId))?.key;
    if (phoneId) to = (await ctx.db.get(phoneId))?.key;
    if (!to || to === key) throw new Error('Nobody to ask');
    const target = await phoneOf(ctx, to);
    if (!target) throw new Error('Nobody to ask');
    const pair = await pairOf(ctx, key, to);
    if (pair?.state === 'blocked') return { code: '', why: 'no' as const };
    const mine = (await ctx.db.query('asks').withIndex('by_from', (q) => q.eq('from', key)).order('desc').take(PER_DAY)).filter((a) => Date.now() - a.at < DAY);
    const before = mine.find((a) => a.to === to && a.answer !== 'gone');
    if (before?.answer === 'no') return { code: '', why: 'no' as const }; // one no is enough for today
    if (before && (await roomOf(ctx, before.code))) {
      await ctx.db.patch(before._id, { at: Date.now(), answer: 'open' });
      return { code: before.code };
    }
    if (mine.length >= PER_DAY) return { code: '', why: 'many' as const };
    const code = await makeRoom(ctx, minutes);
    if (postId) await ctx.db.patch(postId, { answered: true });
    await ctx.db.insert('asks', { from: key, to, code, stranger: pair?.state !== 'yes', at: Date.now(), answer: 'open' });
    return { code };
  },
});

/** The answer of the other person. The one who asked can only take it back ('gone'). */
export const answer = mutation({
  args: { key: v.string(), id: v.id('asks'), say: v.union(v.literal('yes'), v.literal('later'), v.literal('no'), v.literal('gone')) },
  handler: async (ctx: Write, { key, id, say }) => {
    const a = await ctx.db.get(id);
    if (!a || (say === 'gone' ? a.from : a.to) !== key) return;
    await ctx.db.patch(id, { answer: say, at: say === 'gone' ? a.at : Date.now() });
  },
});

export const inbox = query({
  args: { key: v.string() },
  handler: async (ctx: Read, { key }) => {
    const now = Date.now();
    const who = async (k: string) => {
      const p = await phoneOf(ctx, k);
      const pair = await pairOf(ctx, key, k);
      // the last workout is only for friends they share with
      return { phone: p?._id as string, name: p?.name ?? 'Someone', handle: p?.handle ?? '', seen: p?.seen ?? 0, last: shows(pair, k) ? (p?.last ?? null) : null, blocked: pair?.state === 'blocked' };
    };
    const asks = [];
    for (const [index, side] of [['by_to', 'to'], ['by_from', 'from']] as const) {
      const rows = await ctx.db.query('asks').withIndex(index as 'by_to', (q) => q.eq(side as 'to', key)).order('desc').take(20);
      for (const a of rows) {
        if (now - a.at > DAY || a.answer === 'gone') continue;
        const { blocked, ...them } = await who(side === 'to' ? a.from : a.to);
        if (side === 'to' && blocked) continue;
        asks.push({ id: a._id as string, mine: side === 'from', code: a.code, stranger: a.stranger, at: a.at, answer: a.answer, ...them });
      }
    }
    const groups = [];
    for (const m of await ctx.db.query('members').withIndex('by_key', (q) => q.eq('key', key)).take(30)) {
      const g = await ctx.db.get(m.group);
      if (!g) continue;
      const plan = g.plan && now - g.plan.at < 60 * 60_000 ? g.plan : null;
      const call = g.call && now - g.call.at < CALL ? g.call : null;
      groups.push({ code: g.code, name: g.name, admin: g.admin === key, from: (await phoneOf(ctx, g.admin))?.name ?? 'Someone', joined: m.joined, coming: m.coming, plan, call });
    }
    return { asks, groups, friends: await friendsOf(ctx, key) };
  },
});
