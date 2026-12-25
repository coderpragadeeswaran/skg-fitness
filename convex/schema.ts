/* What the server keeps: phones (a name, a username and when it was last here), rooms, groups, requests and the wall.
   No accounts, no email, nothing about health. A picture that somebody sends to a friend is deleted after 24 hours.
   `key` is a random secret made by each phone. It is never sent back to anybody. Others know a phone by the id of its row in `phones`. */
import { defineSchema, defineTable, type DataModelFromSchemaDefinition, type GenericMutationCtx, type GenericQueryCtx } from 'convex/server';
import { v } from 'convex/values';

/* The app is online and the tables have rows. A new field must be v.optional(...), or the next deploy stops.
   (An older version had tables called rooms, people and posts. They are not used any more.) */
export const activity = v.union(v.literal('home'), v.literal('walk'), v.literal('ride'));
export const pick = v.union(activity, v.literal('any'));

const schema = defineSchema({
  phones: defineTable({
    key: v.string(),
    name: v.string(),
    seen: v.number(), // the app was open
    last: v.union(v.null(), v.object({ at: v.number(), minutes: v.number(), activity })), // the last workout with others
    handle: v.optional(v.string()), // the username, like praga45. Nobody else has the same
    adult: v.optional(v.boolean()), // said 18 or over
    listed: v.optional(v.boolean()), // wants to be in the list of who is here now. Only then the others in it see this phone
    // the workout that runs now, see live.ts. Only friends you share with get it
    live: v.optional(v.object({ at: v.number(), until: v.number(), activity, minutes: v.number(), t: v.number(), still: v.boolean(), paused: v.boolean(), done: v.boolean(), move: v.string() })),
    moving: v.optional(v.object({ until: v.number(), activity })), // from an older version, not used any more
    zone: v.optional(v.number()), // minutes ahead of London time, so that a day of a streak ends at midnight at home
  })
    .index('by_key', ['key'])
    .index('by_handle', ['handle'])
    .index('by_listed', ['listed', 'seen']),

  meetings: defineTable({
    code: v.string(),
    minutes: v.number(),
    startsAt: v.union(v.number(), v.null()),
    // the meeting before the workout, see meeting.ts
    round: v.number(),
    activity: v.union(activity, v.null()),
    own: v.boolean(),
    news: v.union(v.null(), v.object({ kind: v.union(v.literal('jinx'), v.literal('changed'), v.literal('swapped'), v.literal('any'), v.literal('own'), v.literal('lead')), who: v.string() })),
    lead: v.union(v.string(), v.null()), // the admin of the group, null between friends
    asked: v.boolean(),
    countTo: v.union(v.number(), v.null()),
    pauses: v.optional(v.array(v.object({ at: v.number(), key: v.string() }))), // "breathe with me": the clock of both stands still
  }).index('by_code', ['code']),

  guests: defineTable({
    room: v.id('meetings'),
    key: v.string(),
    phone: v.id('phones'),
    name: v.string(),
    seen: v.number(),
    here: v.boolean(), // false = left the room
    pick: v.union(pick, v.null()),
    was: v.union(pick, v.null()),
    changedIn: v.number(),
    stays: v.boolean(),
    ready: v.boolean(),
    resting: v.boolean(),
    done: v.boolean(), // finished the round that runs now
    doneAt: v.union(v.number(), v.null()), // the last time they finished this workout
    // only when two people exercise together
    offer: v.optional(v.object({ block: v.number(), moves: v.array(v.string()) })), // what would fit me next. The friend may choose
    gift: v.optional(v.object({ block: v.number(), move: v.string() })), // what the friend chose for me
    five: v.optional(v.number()), // high five at the end of the workout that began then
    moved: v.optional(v.boolean()), // started a workout in this room, so the others in it know this person
    heard: v.optional(v.object({ at: v.number(), line: v.number(), from: v.id('phones') })), // what somebody said while this person stands still
  })
    .index('by_room', ['room', 'key'])
    .index('by_key', ['key']),

  // "Move with me": somebody has to say yes first
  asks: defineTable({
    from: v.string(),
    to: v.string(),
    code: v.string(),
    stranger: v.boolean(), // from the wall
    at: v.number(),
    answer: v.union(v.literal('open'), v.literal('yes'), v.literal('later'), v.literal('no'), v.literal('gone')),
  })
    .index('by_from', ['from'])
    .index('by_to', ['to']),

  groups: defineTable({
    code: v.string(),
    name: v.string(),
    admin: v.string(),
    plan: v.union(v.null(), v.object({ at: v.number(), text: v.string(), activity, minutes: v.number(), said: v.number() })),
    call: v.union(v.null(), v.object({ at: v.number(), room: v.string() })), // "come now"
  }).index('by_code', ['code']),

  members: defineTable({
    group: v.id('groups'),
    key: v.string(),
    phone: v.id('phones'),
    name: v.string(),
    joined: v.boolean(), // false = invited, no answer yet
    coming: v.union(v.boolean(), v.null()), // to the next time
  })
    .index('by_group', ['group', 'key'])
    .index('by_key', ['key']),

  // two people. `one` asked `two`. A pair has one row, never two
  friends: defineTable({
    one: v.string(),
    two: v.string(),
    state: v.union(v.literal('asked'), v.literal('yes'), v.literal('blocked')),
    by: v.string(), // who asked, or who blocked
    at: v.number(),
    streak: v.object({ days: v.number(), last: v.string(), one: v.array(v.string()), two: v.array(v.string()) }), // see streak.ts
    shows: v.optional(v.object({ one: v.boolean(), two: v.boolean() })), // one: true = `two` may watch the workouts of `one`, see live.ts
    cheerOne: v.optional(v.object({ at: v.number(), line: v.number() })), // the last cheer that `one` sent
    cheerTwo: v.optional(v.object({ at: v.number(), line: v.number() })),
  })
    .index('by_one', ['one', 'two'])
    .index('by_two', ['two']),
  sends: defineTable({
    from: v.string(),
    to: v.string(),
    at: v.number(),
    scene: v.string(), // one of the app's own photos
    picture: v.optional(v.id('pictures')), // or an own one
    did: v.string(),
    minutes: v.number(),
    seen: v.boolean(),
  })
    .index('by_to', ['to', 'from'])
    .index('by_from', ['from']),
  pictures: defineTable({ data: v.string() }), // only friends.ts reads this, and deletes it after 24 hours

  notes: defineTable({
    key: v.string(),
    who: v.string(),
    text: v.string(),
    scene: v.string(), // which photo of the app stands behind it
    shown: v.boolean(), // false after two reports
    answered: v.boolean(), // somebody said "I'm with you" or asked to move together
    reports: v.array(v.string()),
    cheers: v.array(v.string()), // from an older version, always empty now
  })
    .index('by_key', ['key'])
    .index('by_shown', ['shown'])
    .index('by_answered', ['shown', 'answered']),
  marks: defineTable({ key: v.string(), note: v.id('notes') }).index('by_key', ['key']), // who reported what, so that it can be forgotten
});
export default schema;

export type Model = DataModelFromSchemaDefinition<typeof schema>;
export type Read = GenericQueryCtx<Model>;
export type Write = GenericMutationCtx<Model>;
