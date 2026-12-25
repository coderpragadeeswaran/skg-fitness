/* "Forget everything": deletes all that the server keeps of one phone. In small portions, so it also works for somebody with
   thousands of rows: the phone calls it again until the answer is true. The row of the phone itself goes last, so a stop in the middle can go on.
   What the others lose with it: the friendship and its number, your posts, and your place in groups and rooms. */
import { mutationGeneric as mutation } from 'convex/server';
import { v } from 'convex/values';
import { leaveGroup } from './groups';
import { phoneOf } from './phones';
import { roomOf } from './rooms';
import type { Write } from './schema';

const PORTION = 40; // rows of each table in one call
const NOBODY = ''; // stands where the key was, in rows that belong to others
/** Reports before this moment have no row in `marks`, so the old posts are looked through. */
const MARKS_SINCE = Date.UTC(2026, 11, 26);

export const forget = mutation({
  args: { key: v.string() },
  handler: async (ctx: Write, { key }): Promise<boolean> => {
    let full = false; // some table still has more
    const portion = <T>(rows: T[]): T[] => ((full ||= rows.length === PORTION), rows);

    for (const row of portion(await ctx.db.query('notes').withIndex('by_key', (q) => q.eq('key', key)).take(PORTION))) await ctx.db.delete(row._id);
    // a report stays counted, but nobody can tell any more who it was
    const unmark = async (id: Parameters<typeof ctx.db.get<'notes'>>[0]) => {
      const note = await ctx.db.get(id);
      if (note) await ctx.db.patch(id, { reports: note.reports.map((k) => (k === key ? NOBODY : k)), cheers: [] });
    };
    for (const m of portion(await ctx.db.query('marks').withIndex('by_key', (q) => q.eq('key', key)).take(PORTION))) {
      await unmark(m.note);
      await ctx.db.delete(m._id);
    }
    for (const note of await ctx.db.query('notes').withIndex('by_creation_time', (q) => q.lt('_creationTime', MARKS_SINCE)).take(500))
      if (note.reports.includes(key) || note.cheers.includes(key)) await unmark(note._id);

    for (const s of portion(await ctx.db.query('sends').withIndex('by_from', (q) => q.eq('from', key)).take(PORTION))) {
      if (s.picture && (await ctx.db.get(s.picture))) await ctx.db.delete(s.picture);
      await ctx.db.delete(s._id);
    }
    for (const s of portion(await ctx.db.query('sends').withIndex('by_to', (q) => q.eq('to', key)).take(PORTION))) await ctx.db.delete(s._id);
    for (const p of portion(await ctx.db.query('friends').withIndex('by_one', (q) => q.eq('one', key)).take(PORTION))) await ctx.db.delete(p._id);
    for (const p of portion(await ctx.db.query('friends').withIndex('by_two', (q) => q.eq('two', key)).take(PORTION))) await ctx.db.delete(p._id);
    for (const a of portion(await ctx.db.query('asks').withIndex('by_from', (q) => q.eq('from', key)).take(PORTION))) await ctx.db.delete(a._id);
    for (const a of portion(await ctx.db.query('asks').withIndex('by_to', (q) => q.eq('to', key)).take(PORTION))) await ctx.db.delete(a._id);

    for (const m of portion(await ctx.db.query('members').withIndex('by_key', (q) => q.eq('key', key)).take(PORTION))) {
      const g = await ctx.db.get(m.group);
      if (!g) {
        await ctx.db.delete(m._id);
        continue;
      }
      const called = g.call && (await roomOf(ctx, g.call.room));
      if (called?.lead === key) await ctx.db.patch(called._id, { lead: NOBODY });
      await leaveGroup(ctx, g, m); // the admin hands the group on
    }
    for (const g of portion(await ctx.db.query('guests').withIndex('by_key', (q) => q.eq('key', key)).take(PORTION))) {
      await ctx.db.delete(g._id);
      const room = await ctx.db.get(g.room);
      if (!room) continue;
      const others = await ctx.db.query('guests').withIndex('by_room', (q) => q.eq('room', g.room)).take(200);
      for (const p of others) if (p.heard?.from === g.phone) await ctx.db.patch(p._id, { heard: undefined });
      if (!others.length) await ctx.db.delete(room._id);
      else
        await ctx.db.patch(room._id, {
          lead: room.lead === key ? NOBODY : room.lead,
          news: room.news?.who === key ? null : room.news,
          pauses: room.pauses?.map((p) => (p.key === key ? { ...p, key: NOBODY } : p)), // the time that stood still counts for the others
        });
    }
    if (full) return false;
    const me = await phoneOf(ctx, key);
    if (me) await ctx.db.delete(me._id);
    return true;
  },
});
