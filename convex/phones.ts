/* A phone that has the app open says "here" now and then. So others can see if somebody is really there.
   Also here: usernames, and finding people. A username is not a login: there is no password, the phone is still known by its secret key. */
import { mutationGeneric as mutation, queryGeneric as query } from 'convex/server';
import { v } from 'convex/values';
import { blocked, blockedBy } from './pairs';
import type { Read, Write } from './schema';
import { cleanHandle, cleanName, isHandle } from './words';

const HERE = 60_000; // ms without a sign: not here any more
const LIST = 30; // people in the list of who is here now

export const phoneOf = (ctx: Read, key: string) => ctx.db.query('phones').withIndex('by_key', (q) => q.eq('key', key)).unique();
const byHandle = (ctx: Read, handle: string) => ctx.db.query('phones').withIndex('by_handle', (q) => q.eq('handle', handle)).unique();

/** The row of this phone, made on the first visit. */
export async function here(ctx: Write, key: string, name: string, more: { zone?: number; adult?: boolean; listed?: boolean } = {}) {
  const me = await phoneOf(ctx, key);
  const now = { name: cleanName(name), seen: Date.now(), ...more };
  if (!me) return ctx.db.insert('phones', { key, ...now, last: null });
  await ctx.db.patch(me._id, now);
  return me._id;
}

export const hello = mutation({
  args: { key: v.string(), name: v.string(), zone: v.optional(v.number()), adult: v.optional(v.boolean()), listed: v.optional(v.boolean()) },
  handler: async (ctx: Write, { key, name, zone, adult, listed }) => void (await here(ctx, key, name, { ...(zone === undefined ? {} : { zone }), ...(adult === undefined ? {} : { adult }), ...(listed === undefined ? {} : { listed: listed && !!adult }) })),
});
/** The clock that all phones share. */
export const time = mutation({ args: {}, handler: async () => Date.now() });

// ------------------------------------------------------------ usernames
/** Which of these can I still have? My own one counts as free. */
export const free = query({
  args: { key: v.string(), handles: v.array(v.string()) },
  handler: async (ctx: Read, { key, handles }) => {
    const list = [];
    for (const h of handles.slice(0, 12)) {
      if (!isHandle(h)) continue;
      const who = await byHandle(ctx, h);
      if (!who || who.key === key) list.push(h);
    }
    return list;
  },
});
/** Takes a username, true when it worked. Two phones can press at the same moment: Convex runs them one after the other, so only one gets it. */
export const claim = mutation({
  args: { key: v.string(), name: v.string(), handle: v.string() },
  handler: async (ctx: Write, { key, name, handle }) => {
    if (!isHandle(handle)) return false;
    const who = await byHandle(ctx, handle);
    if (who && who.key !== key) return false;
    await ctx.db.patch(await here(ctx, key, name), { handle });
    return true;
  },
});

// ------------------------------------------------------------ finding people
/** One person, by the whole username. No list of similar ones, so nobody can look through all people. */
export const find = query({
  args: { key: v.string(), handle: v.string() },
  handler: async (ctx: Read, { key, handle }) => {
    const p = await byHandle(ctx, cleanHandle(handle));
    if (!p || p.key === key || (await blocked(ctx, key, p.key))) return null;
    return { phone: p._id as string, name: p.name, handle: p.handle!, seen: p.seen };
  },
});
/** Who has the app open now. In it are only people who said 18 or over AND want to be in it, and only they can see it. */
export const online = query({
  args: { key: v.string() },
  handler: async (ctx: Read, { key }) => {
    const me = await phoneOf(ctx, key);
    if (!me?.adult || !me.listed) return [];
    const away = await blockedBy(ctx, key);
    const rows = await ctx.db.query('phones').withIndex('by_listed', (q) => q.eq('listed', true).gt('seen', Date.now() - HERE)).order('desc').take(LIST);
    return rows.filter((p) => p.key !== key && !away.has(p.key)).map((p) => ({ phone: p._id as string, name: p.name, handle: p.handle ?? '', seen: p.seen }));
  },
});
