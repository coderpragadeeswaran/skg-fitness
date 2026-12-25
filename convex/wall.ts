/* The wall: short posts from anybody. It has to hold when lakhs of people write, so nobody ever gets everything:
   a phone asks for ten posts, and for the next ten when it is there. Every read goes through an index and stops early.
   The order in each ten: (first time only) people you moved with and your groups, then a few that nobody answered yet, then the newest. */
import { mutationGeneric as mutation, queryGeneric as query, type DocumentByName } from 'convex/server';
import { v } from 'convex/values';
import { blockedBy } from './pairs';
import type { Model, Read, Write } from './schema';
import { cleanName, cleanText } from './words';

type Post = DocumentByName<Model, 'notes'>;
const PAGE = 10;
const LONELY = 3; // posts without an answer in each ten
const NEAR = 4; // posts of people you know at the start
const KNOWN = 40; // how many of them are looked at
const REPORTS = 2; // so many take a post away for everybody
const PER_DAY = 5; // posts of one phone
const DAY = 86_400_000;

/** The latest posts of friends and groups. */
async function near(ctx: Read, key: string, phones: string[]): Promise<Post[]> {
  const keys = new Set<string>();
  for (const one of phones.slice(0, KNOWN)) {
    const id = ctx.db.normalizeId('phones', one);
    const phone = id && (await ctx.db.get(id));
    if (phone) keys.add(phone.key);
  }
  for (const mine of await ctx.db.query('members').withIndex('by_key', (q) => q.eq('key', key)).take(5))
    for (const m of await ctx.db.query('members').withIndex('by_group', (q) => q.eq('group', mine.group)).take(20)) if (mine.joined && m.joined) keys.add(m.key);
  keys.delete(key);
  const found: Post[] = [];
  for (const k of [...keys].slice(0, KNOWN)) {
    const [last] = await ctx.db.query('notes').withIndex('by_key', (q) => q.eq('key', k)).order('desc').take(1);
    if (last?.shown && Date.now() - last._creationTime < 3 * DAY) found.push(last);
  }
  return found.sort((a, b) => b._creationTime - a._creationTime).slice(0, NEAR);
}

/** Ten posts. `lonely` and `all` say how far the two lists were read (a time), the phone sends them back for the next ten.
    A post never comes twice and none is left out: each list jumps over what the other one gave already. */
export const feed = query({
  args: { key: v.string(), phones: v.array(v.string()), lonely: v.union(v.number(), v.null()), all: v.union(v.number(), v.null()) },
  handler: async (ctx: Read, { key, phones, ...from }) => {
    const first = from.all === null;
    let lonely = from.lonely ?? Number.MAX_SAFE_INTEGER;
    let all = from.all ?? Number.MAX_SAFE_INTEGER;
    const list = first ? await near(ctx, key, phones) : [];
    const known = new Set(list.map((p) => p._id));

    const quiet = await ctx.db
      .query('notes')
      .withIndex('by_answered', (q) => q.eq('shown', true).eq('answered', false).lt('_creationTime', Math.min(lonely, all)))
      .order('desc')
      .take(LONELY);
    if (quiet.length) lonely = quiet[quiet.length - 1]._creationTime;
    list.push(...quiet.filter((p) => !known.has(p._id)));

    let end = false;
    while (list.length < PAGE && !end) {
      const more = await ctx.db.query('notes').withIndex('by_shown', (q) => q.eq('shown', true).lt('_creationTime', all)).order('desc').take(PAGE);
      end = more.length < PAGE;
      for (const p of more) {
        if (list.length >= PAGE) {
          end = false;
          break;
        }
        all = p._creationTime;
        if (known.has(p._id) || (!p.answered && p._creationTime >= lonely)) continue; // was in one of the other lists
        list.push(p);
      }
    }
    const away = await blockedBy(ctx, key);
    return {
      posts: list
        .filter((p) => !p.reports.includes(key) && !away.has(p.key))
        .map((p) => ({ id: p._id as string, who: p.who, text: p.text, scene: p.scene, at: p._creationTime, mine: p.key === key, near: known.has(p._id) })),
      lonely,
      all,
      end,
    };
  },
});

export const add = mutation({
  args: { text: v.string(), name: v.string(), key: v.string(), scene: v.string() },
  handler: async (ctx: Write, { text, name, key, scene }) => {
    const clean = cleanText(text);
    if (!clean) throw new Error('This text cannot go on the wall');
    const mine = await ctx.db.query('notes').withIndex('by_key', (q) => q.eq('key', key)).order('desc').take(PER_DAY);
    if (mine.length === PER_DAY && Date.now() - mine[PER_DAY - 1]._creationTime < DAY) throw new Error('Enough for today');
    // scene = the name of one of the app's own photos. Nobody can put a picture of their own here
    return (await ctx.db.insert('notes', { key, who: cleanName(name), text: clean, scene: /^[a-z0-9-]{1,24}$/.test(scene) ? scene : '', shown: true, answered: false, reports: [], cheers: [] })) as string;
  },
});

export const cheer = mutation({
  args: { id: v.id('notes'), key: v.string() },
  handler: async (ctx: Write, { id, key }) => {
    const p = await ctx.db.get(id);
    if (p && p.key !== key && !p.answered) await ctx.db.patch(id, { answered: true });
  },
});

export const report = mutation({
  args: { id: v.id('notes'), key: v.string() },
  handler: async (ctx: Write, { id, key }) => {
    const p = await ctx.db.get(id);
    if (!p || p.reports.includes(key)) return;
    const reports = [...p.reports, key];
    await ctx.db.insert('marks', { key, note: id });
    await ctx.db.patch(id, { reports, shown: reports.length < REPORTS });
  },
});

export const takeDown = mutation({
  args: { id: v.id('notes'), key: v.string() },
  handler: async (ctx: Write, { id, key }) => {
    const p = await ctx.db.get(id);
    if (p?.key === key) await ctx.db.delete(id);
  },
});
