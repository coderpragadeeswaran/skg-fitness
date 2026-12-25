/* Live sharing: a friend can watch your workout, but only when you switched it on for exactly this friend.
   It is off at the start. Being friends is not enough. Off again counts at once, also in the middle of a workout, and nobody is told.
   What goes out is small: which move, how far you are, paused or done. No picture, no camera, no place. */
import { mutationGeneric as mutation } from 'convex/server';
import { v } from 'convex/values';
import { rightLength } from './meeting';
import { hush, other, pairOf, pairsOf, shows, sideOf } from './pairs';
import { phoneOf } from './phones';
import { activity, type Write } from './schema';

const CHEER = 15_000; // ms between two cheers of the same person
const mine = { key: v.string(), phone: v.string() }; // phone = the public id of the friend

/** On or off for one friend. */
export const share = mutation({
  args: { ...mine, on: v.boolean() },
  handler: async (ctx: Write, { key, phone, on }) => {
    const them = await other(ctx, key, phone);
    const pair = them && (await pairOf(ctx, key, them.key));
    if (pair?.state !== 'yes') return;
    await ctx.db.patch(pair._id, { shows: { one: false, two: false, ...pair.shows, [sideOf(pair, key)]: on } });
    if (!on) await hush(ctx, key);
  },
});
/** Off for everybody. */
export const stop = mutation({
  args: { key: v.string() },
  handler: async (ctx: Write, { key }) => {
    for (const pair of await pairsOf(ctx, key)) if (shows(pair, key)) await ctx.db.patch(pair._id, { shows: { one: false, two: false, ...pair.shows, [sideOf(pair, key)]: false } });
    await hush(ctx, key);
  },
});

/** Where this phone is in its workout. It is said when something changes, not every second: the other phone counts on by itself.
    null = the workout is left. When nobody may see it, it is not even written down. */
export const say = mutation({
  args: {
    key: v.string(),
    now: v.union(v.null(), v.object({ activity, minutes: v.number(), t: v.number(), still: v.boolean(), paused: v.boolean(), done: v.boolean(), move: v.string() })),
  },
  handler: async (ctx: Write, { key, now }) => {
    const me = await phoneOf(ctx, key);
    if (!me || (now && !(await pairsOf(ctx, key)).some((p) => shows(p, key)))) return;
    if (!now || !rightLength(now.minutes)) return ctx.db.patch(me._id, { live: undefined });
    const at = Date.now();
    const left = Math.max(0, now.minutes * 60 - Math.max(0, now.t)) + 20;
    const until = at + (now.done ? 60 : now.still ? left + 600 : left) * 1000; // a phone that goes dark is not live for ever
    await ctx.db.patch(me._id, { live: { ...now, move: now.move.slice(0, 24), at, until } });
  },
});

/** Only for somebody who lets you watch. Not words, only the number of a line the app knows. So a cheer is always a kind one. */
export const cheer = mutation({
  args: { ...mine, line: v.number() },
  handler: async (ctx: Write, { key, phone, line }) => {
    const them = await other(ctx, key, phone);
    const pair = them && (await pairOf(ctx, key, them.key));
    if (!pair || !shows(pair, them.key) || !them.live || them.live.done || them.live.until < Date.now()) return;
    const field = pair.one === key ? 'cheerOne' : 'cheerTwo';
    if (Date.now() - (pair[field]?.at ?? 0) >= CHEER) await ctx.db.patch(pair._id, { [field]: { at: Date.now(), line } });
  },
});
