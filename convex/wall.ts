/* The wall. Short posts from anybody, newest first, only a few. Two reports take a post away for everybody. */
import { mutationGeneric as mutation, queryGeneric as query, type DataModelFromSchemaDefinition, type GenericMutationCtx, type GenericQueryCtx } from 'convex/server';
import { v } from 'convex/values';
import type schema from './schema';
import { cleanName, cleanText } from './words';

type Model = DataModelFromSchemaDefinition<typeof schema>;
const SHOWN = 8; // a few a day, then it ends
const REPORTS = 2;
const PER_DAY = 5; // posts of one phone

export const list = query({
  args: { key: v.string() },
  handler: async (ctx: GenericQueryCtx<Model>, { key }) => {
    const latest = await ctx.db.query('posts').order('desc').take(60);
    return latest
      .filter((p) => p.reports.length < REPORTS && !p.reports.includes(key))
      .slice(0, SHOWN)
      .map((p) => ({ id: p._id as string, who: p.who, city: '', text: p.text, at: p._creationTime, mine: p.key === key }));
  },
});

export const add = mutation({
  args: { text: v.string(), name: v.string(), key: v.string() },
  handler: async (ctx: GenericMutationCtx<Model>, { text, name, key }) => {
    const clean = cleanText(text);
    if (!clean) throw new Error('This text cannot go on the wall');
    const mine = await ctx.db.query('posts').withIndex('by_key', (q) => q.eq('key', key)).order('desc').take(PER_DAY);
    if (mine.length === PER_DAY && Date.now() - mine[PER_DAY - 1]._creationTime < 86_400_000) throw new Error('Enough for today');
    await ctx.db.insert('posts', { key, who: cleanName(name), text: clean, reports: [], cheers: [] });
  },
});

export const cheer = mutation({
  args: { id: v.id('posts'), key: v.string() },
  handler: async (ctx: GenericMutationCtx<Model>, { id, key }) => {
    const p = await ctx.db.get(id);
    if (p && !p.cheers.includes(key)) await ctx.db.patch(id, { cheers: [...p.cheers, key].slice(-500) });
  },
});

export const report = mutation({
  args: { id: v.id('posts'), key: v.string() },
  handler: async (ctx: GenericMutationCtx<Model>, { id, key }) => {
    const p = await ctx.db.get(id);
    if (p && !p.reports.includes(key)) await ctx.db.patch(id, { reports: [...p.reports, key] });
  },
});

export const takeDown = mutation({
  args: { id: v.id('posts'), key: v.string() },
  handler: async (ctx: GenericMutationCtx<Model>, { id, key }) => {
    const p = await ctx.db.get(id);
    if (p?.key === key) await ctx.db.delete(id);
  },
});
