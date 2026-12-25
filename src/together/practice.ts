/* Practice friends: somebody to try the whole flow with, when nobody is around. Praga's idea.
   Everything is real except the other person: the same pages, and the same rules of the meeting (convex/meeting.ts and rooms.ts).
   Only the tables lie in the memory of this window. So it works without internet, and nothing of it reaches the server.
   A practice friend follows fixed steps, one `Way` each. `nextAct` says what comes next, the rest of this file waits a moment and does it.
   Groups, the wall, friends and streaks are for real people only: this wire refuses every function that is not about a room. */
import { create } from 'zustand';
import { NO_LIMITS, versionsFor } from '../workout/moves';
import { momentAt, partsFor, type Minutes } from '../workout/plan';
import { STOP, type Activity, type Pick } from '../../convex/meeting';
import { browserWire, oneByOne, type Tables } from './local';
import type { RoomView, Wire } from './types';

/* same    picks what you picked: Jinx
   change  picks something else, and changes for you when you stay
   swap    picks something else, and changes in the same moment as you. When you stay, both stay
   late    picks the same, but the yes to "Can we start?" does not come in time. Then hops in */
export type Way = 'same' | 'change' | 'swap' | 'late';
interface Player {
  id: string;
  name: string;
  way: Way;
}
export const practiceCode = (id: string) => 'TRY-' + id.toUpperCase(); // real rooms have five letters, so these two never meet
export const isPractice = (code: string) => code.startsWith('TRY-');

/** Who you try it with, and how far the request is. */
export const usePractice = create<{ friend: Player | null; ask: 'open' | 'yes' }>(() => ({ friend: null, ask: 'open' }));

// ------------------------------------------------------------ what the friend does next
export type Act = { do: 'choose'; pick: Activity } | { do: 'stay' } | { do: 'ready' } | { do: 'hop' };
const SOMETHING_ELSE: Record<Pick, Activity> = { home: 'walk', walk: 'ride', ride: 'walk', any: 'walk' };

/** Looks at the room and says what this friend does now, or null: it is your turn. You always go before, so nobody rushes you. */
export function nextAct(way: Way, room: RoomView): Act | null {
  const me = room.people.find((p) => p.me);
  const friend = room.people.find((p) => !p.me);
  if (!me?.pick || !friend) return null;
  if (room.startsAt !== null) return way === 'late' && !friend.ready ? { do: 'hop' } : null;
  const follows = way === 'same' || way === 'late';
  if (!friend.picked) return { do: 'choose', pick: follows && me.pick !== 'any' ? me.pick : SOMETHING_ELSE[me.pick] };
  if (room.activity || room.own) return me.ready && !friend.ready && way !== 'late' ? { do: 'ready' } : null;
  // different picks
  if (me.pick === 'any') return null;
  if (follows || (way === 'change' && me.stays)) return { do: 'choose', pick: me.pick };
  return way === 'swap' && me.stays && !friend.stays ? { do: 'stay' } : null;
}
/** ms before each of these. A person needs a moment too. */
const PAUSE: Record<Act['do'], number> = { choose: 1700, stay: 1900, ready: 1500, hop: 1700 };
const ASKED = 3000; // until the yes to your request
const COMES = 1500; // from the yes to the room
const SIGN = 8000; // "I am still here"

// ------------------------------------------------------------ the tables, only in memory
let tables: Tables = {};
const hears = new Set<() => void>();
const server = browserWire({
  load: () => tables,
  save: () => hears.forEach((look) => look()),
  inTurn: oneByOne(),
  listen: (look) => (hears.add(look), () => void hears.delete(look)),
});
const onlyRooms = (fn: string) => {
  if (!fn.startsWith('rooms:')) throw new Error('Practice friends are only for trying a workout');
};
/** The same line as to the real server, for a room with a practice friend. */
export const practiceWire: Wire = {
  live: false,
  online: () => true,
  now: Date.now,
  read: async (fn, args) => (onlyRooms(fn), server.read(fn, args)),
  follow: (fn, args, got) => (onlyRooms(fn), server.follow(fn, args, got)),
  async run<T>(fn: string, args: object) {
    onlyRooms(fn);
    const { pick, round, code } = args as { pick?: Pick; round: number; code: string };
    const theirs = seen?.people.find((p) => !p.me)?.pick;
    const mine = seen?.people.find((p) => p.me)?.pick;
    // you change to the pick of the friend who swaps: this one changed to yours in the same moment. The rules do the rest
    if (fn === 'rooms:choose' && usePractice.getState().friend?.way === 'swap' && mine && theirs && mine !== theirs && pick === theirs)
      return server.runAll([[fn, { code, key: FRIEND, pick: mine, round }], [fn, args]]) as Promise<T>;
    return server.run<T>(fn, args);
  },
};

// ------------------------------------------------------------ playing the friend
const FRIEND = 'practice'; // the friend's key in the tables
let seen: RoomView | null = null; // the room as you see it
let stop = () => {};

/** Asks a practice friend: the request, the yes, and then this friend is in the room with you. */
export async function openPractice(friend: Player, minutes: Minutes, key: string) {
  stop();
  tables = {};
  seen = null;
  usePractice.setState({ friend, ask: 'open' });
  const code = practiceCode(friend.id);
  await server.run('rooms:create', { minutes });
  tables.meetings[0].code = code;

  const act = (fn: string, more: object = {}) => server.run('rooms:' + fn, { code, key: FRIEND, ...more }).catch(() => {});
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const after = (ms: number, job: () => void) => {
    const timer = setTimeout(() => (timers.delete(timer), job()), ms);
    timers.add(timer);
    return timer;
  };
  after(ASKED, () => usePractice.setState({ ask: 'yes' }));
  after(ASKED + COMES, () => void act('join', { name: friend.name }));

  // before the start: one step after the other
  let next = '';
  let waiting: ReturnType<typeof setTimeout> | undefined;
  const look = (room: RoomView | null) => {
    seen = room;
    const step = room && nextAct(friend.way, room);
    const now = step ? JSON.stringify(step) + room.round : '';
    if (now === next) return;
    next = now;
    clearTimeout(waiting);
    if (!step) return;
    const { do: what, ...more } = step;
    waiting = after(PAUSE[what], () => void act(what, { ...more, round: room.round }));
  };
  const off = server.follow('rooms:view', { code, key }, look);

  // in the workout: a sign now and then, the next moves, and the high five
  let sign = 0;
  let block = -1;
  let done = false;
  const beat = setInterval(() => {
    if (Date.now() - sign > SIGN) void act('tell'), (sign = Date.now());
    if (!seen?.startsAt || done) return;
    const stood = seen.pauses.reduce((sum, p) => sum + Math.min(STOP, Math.max(0, Date.now() - p.at)), 0);
    const now = momentAt(seen.minutes, (Date.now() - seen.startsAt - stood) / 1000, seen.activity ?? 'home');
    if (now.done) {
      done = true;
      void act('tell', { done: true });
      return void after(1600, () => void act('five'));
    }
    if (!now.resting || now.block === block || seen.activity !== 'home') return;
    block = now.block;
    const { family } = partsFor(seen.minutes)[block];
    const moves = versionsFor(family, NO_LIMITS).slice(0, 2).map((v) => v.name);
    if (moves.length > 1) void act('offer', { block, moves });
    if (block % 3 === 1) after(3000, () => void giveBack(block)); // now and then this friend picks yours
  }, 400);
  const giveBack = (at: number) => {
    const offer = seen?.people.find((p) => p.me)?.offer;
    if (offer?.block === at) void act('give', { move: offer.moves[0] });
  };

  stop = () => {
    timers.forEach(clearTimeout);
    clearInterval(beat);
    off();
    stop = () => {};
  };
}
/** It is over, or you left. */
export function closePractice() {
  stop();
  tables = {};
  seen = null;
  usePractice.setState({ friend: null, ask: 'open' });
}
