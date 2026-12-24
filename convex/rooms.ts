/* Rooms: a link with five letters. Everybody in it gets the same start time, so all phones run the same seconds. */
import { mutationGeneric as mutation, queryGeneric as query, type GenericMutationCtx, type GenericQueryCtx, type DataModelFromSchemaDefinition } from 'convex/server';
import { v } from 'convex/values';
import type schema from './schema';
import { cleanName } from './words';

type Model = DataModelFromSchemaDefinition<typeof schema>;
type Read = GenericQueryCtx<Model>;
type Write = GenericMutationCtx<Model>;
const LEAD = 6000; // ms until the first second, so that every phone has heard about it
const MOST = 20; // people in one room
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

const roomOf = (ctx: Read, code: string) => ctx.db.query('rooms').withIndex('by_code', (q) => q.eq('code', code.toUpperCase())).unique();

/** The clock that all phones share. */
export const time = mutation({ args: {}, handler: async () => Date.now() });

export const create = mutation({
  args: { minutes: v.number(), name: v.string() },
  handler: async (ctx: Write, { minutes, name }) => {
    if (![3, 6, 10].includes(minutes)) throw new Error('No workout with this length');
    let code = '';
    do code = Array.from({ length: 5 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
    while (await roomOf(ctx, code));
    await ctx.db.insert('rooms', { code, minutes, host: cleanName(name), startsAt: null });
    return code;
  },
});

export const join = mutation({
  args: { code: v.string(), name: v.string(), key: v.string() },
  handler: async (ctx: Write, { code, name, key }) => {
    const room = await roomOf(ctx, code);
    if (!room) return; // the view says that there is no such room
    const me = await ctx.db.query('people').withIndex('by_room', (q) => q.eq('room', room._id).eq('key', key)).unique();
    if (me) return ctx.db.patch(me._id, { name: cleanName(name), seen: Date.now() });
    const all = await ctx.db.query('people').withIndex('by_room', (q) => q.eq('room', room._id)).take(MOST);
    if (all.length >= MOST) throw new Error('This room is full');
    await ctx.db.insert('people', { room: room._id, key, name: cleanName(name), seen: Date.now(), resting: false, done: false, doneAt: null });
  },
});

export const view = query({
  args: { code: v.string(), key: v.string() },
  handler: async (ctx: Read, { code, key }) => {
    const room = await roomOf(ctx, code);
    if (!room) return null;
    const people = await ctx.db.query('people').withIndex('by_room', (q) => q.eq('room', room._id)).take(MOST);
    return {
      code: room.code,
      minutes: room.minutes,
      host: room.host,
      startsAt: room.startsAt,
      people: people.map((p) => ({ id: p._id as string, name: p.name, me: p.key === key, seen: p.seen, resting: p.resting, done: p.done })),
      runs: people.filter((p) => p.doneAt && p.key !== key).map((p) => ({ name: p.name, at: p.doneAt! })),
    };
  },
});

export const begin = mutation({
  args: { code: v.string(), key: v.string() },
  handler: async (ctx: Write, { code, key }) => {
    const room = await roomOf(ctx, code);
    if (!room) return;
    const people = await ctx.db.query('people').withIndex('by_room', (q) => q.eq('room', room._id)).take(MOST);
    if (!people.some((p) => p.key === key)) return; // only somebody in the room can start it
    if (room.startsAt && Date.now() - room.startsAt < 5000) return; // two people pressed at once
    for (const p of people) await ctx.db.patch(p._id, { done: false, resting: false });
    await ctx.db.patch(room._id, { startsAt: Date.now() + LEAD });
  },
});

/** "I am still here", with or without news. */
export const tell = mutation({
  args: { code: v.string(), key: v.string(), resting: v.optional(v.boolean()), done: v.optional(v.boolean()) },
  handler: async (ctx: Write, { code, key, resting, done }) => {
    const room = await roomOf(ctx, code);
    const me = room && (await ctx.db.query('people').withIndex('by_room', (q) => q.eq('room', room._id).eq('key', key)).unique());
    if (!me) return;
    await ctx.db.patch(me._id, { seen: Date.now(), ...(resting === undefined ? {} : { resting }), ...(done ? { done, doneAt: Date.now() } : {}) });
  },
});
