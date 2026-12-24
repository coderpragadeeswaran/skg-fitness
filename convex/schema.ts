/* What the server keeps: rooms, who is in them, and the wall. No accounts, no email, no photos, no health data.
   `key` is a random secret made by each phone. It is never sent back to anybody. */
import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  rooms: defineTable({
    code: v.string(),
    minutes: v.number(),
    host: v.string(),
    startsAt: v.union(v.number(), v.null()),
  }).index('by_code', ['code']),
  people: defineTable({
    room: v.id('rooms'),
    key: v.string(),
    name: v.string(),
    seen: v.number(),
    resting: v.boolean(),
    doneAt: v.union(v.number(), v.null()), // the last time they finished this workout
    done: v.boolean(), // finished the round that runs now
  }).index('by_room', ['room', 'key']),
  posts: defineTable({
    key: v.string(),
    who: v.string(),
    text: v.string(),
    reports: v.array(v.string()),
    cheers: v.array(v.string()),
  }).index('by_key', ['key']),
});
