/* Two people who know each other have one row in `friends`. These are the small questions that friends.ts, live.ts and asks.ts ask about it. */
import type { DocumentByName } from 'convex/server';
import type { Model, Read, Write } from './schema';

export type Pair = DocumentByName<Model, 'friends'>;
export const MOST = 100; // friends of one phone

export async function pairOf(ctx: Read, a: string, b: string) {
  const find = (one: string, two: string) => ctx.db.query('friends').withIndex('by_one', (q) => q.eq('one', one).eq('two', two)).unique();
  return (await find(a, b)) ?? (await find(b, a));
}
export async function pairsOf(ctx: Read, key: string) {
  const asked = await ctx.db.query('friends').withIndex('by_one', (q) => q.eq('one', key)).take(MOST);
  const got = await ctx.db.query('friends').withIndex('by_two', (q) => q.eq('two', key)).take(MOST);
  return [...asked, ...got];
}
/** The other phone, from its public id. */
export async function other(ctx: Read, key: string, phone: string) {
  const id = ctx.db.normalizeId('phones', phone);
  const row = id && (await ctx.db.get(id));
  return row && row.key !== key ? row : null;
}
export const sideOf = (pair: Pair, key: string) => (pair.one === key ? 'one' : 'two');

/** True only when they are friends AND `key` switched live sharing on for exactly this friend. Every look at a workout asks this. */
export const shows = (pair: Pair | null | undefined, key: string) => pair?.state === 'yes' && pair.shows?.[sideOf(pair, key)] === true;

/** Nobody may see this phone's workout any more? Then the server forgets it too. */
export async function hush(ctx: Write, key: string) {
  const me = await ctx.db.query('phones').withIndex('by_key', (q) => q.eq('key', key)).unique();
  if (me?.live && !(await pairsOf(ctx, key)).some((p) => shows(p, key))) await ctx.db.patch(me._id, { live: undefined });
}

/** True when one of the two blocked the other. Then there are no requests and no invites. */
export const blocked = async (ctx: Read, a: string, b: string) => (await pairOf(ctx, a, b))?.state === 'blocked';
/** Everybody this phone has nothing to do with any more. */
export const blockedBy = async (ctx: Read, key: string) => new Set((await pairsOf(ctx, key)).filter((p) => p.state === 'blocked').map((p) => (p.one === key ? p.two : p.one)));
