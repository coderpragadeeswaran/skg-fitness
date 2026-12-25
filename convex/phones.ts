/* A phone that has the app open says "here" now and then. So others can see if somebody is really there. */
import { mutationGeneric as mutation } from 'convex/server';
import { v } from 'convex/values';
import type { Read, Write } from './schema';
import { cleanName } from './words';

export const phoneOf = (ctx: Read, key: string) => ctx.db.query('phones').withIndex('by_key', (q) => q.eq('key', key)).unique();

/** The row of this phone, made on the first visit. */
export async function here(ctx: Write, key: string, name: string, zone?: number) {
  const me = await phoneOf(ctx, key);
  const now = { name: cleanName(name), seen: Date.now(), ...(zone === undefined ? {} : { zone }) };
  if (!me) return ctx.db.insert('phones', { key, ...now, last: null });
  await ctx.db.patch(me._id, now);
  return me._id;
}

export const hello = mutation({
  args: { key: v.string(), name: v.string(), zone: v.optional(v.number()) },
  handler: async (ctx: Write, { key, name, zone }) => void (await here(ctx, key, name, zone)),
});
/** The clock that all phones share. */
export const time = mutation({ args: {}, handler: async () => Date.now() });
