/* What the pages get to see of the others. The shapes come from the queries in /convex. */
import type { Activity, News, Pick } from '../../convex/meeting';
import type { Minutes } from '../workout/plan';
export type { Activity, Pick };

export interface Person {
  id: string; // the public id of their phone
  name: string;
  me: boolean;
  here: boolean; // heard from a moment ago
  picked: boolean;
  pick: Pick | null; // null also when you may not see it yet
  stays: boolean;
  ready: boolean;
  resting: boolean;
  done: boolean;
  offer: { block: number; moves: string[] } | null; // you may choose their next move
  gift: { block: number; move: string } | null; // what they chose for you
  five: boolean; // high five at the end
  heard: { at: number; line: number; name: string } | null; // what somebody said while you stand still. Only on yourself
}
export interface RoomView {
  code: string;
  minutes: Minutes;
  startsAt: number | null; // ms of the shared clock
  round: number;
  activity: Activity | null; // agreed on
  own: boolean; // everybody does their own
  news: { kind: News['kind']; who: string } | null;
  lead: string; // id of the admin, '' between friends
  asked: boolean; // groups: the admin asked "Can we start?"
  countTo: number | null; // the others have time until then to say yes
  people: Person[];
  pauses: { at: number; mine: boolean }[]; // "breathe with me"
  gone: string[]; // names of people who left
  runs: { name: string; at: number }[]; // did this workout earlier: you can still go beside them
}
/** Somebody you found by username or in the list of who is here. */
export interface Found {
  phone: string;
  name: string;
  handle: string;
  seen: number;
}
/** Where somebody is in a workout. Only friends they share with get it. */
export interface LiveNow {
  activity: Activity;
  minutes: number;
  t: number; // seconds into the workout
  still: boolean; // the clock stands
  paused: boolean; // they take a break
  done: boolean;
  move: string; // the name of the move, as in src/workout/moves.ts
}
export type Live = LiveNow & { at: number; until: number }; // at = when it was said, until = over by then
export interface Ask {
  id: string;
  mine: boolean; // you asked, or they
  phone: string;
  name: string;
  handle: string;
  here: boolean; // they have the app open now
  code: string; // the room
  stranger: boolean; // not friends
  at: number;
  answer: 'open' | 'yes' | 'later' | 'no';
  last: { at: number; minutes: number; activity: Activity } | null;
}
export interface Plan {
  at: number; // when it happens
  text: string;
  activity: Activity;
  minutes: Minutes;
  said: number; // when the admin wrote it
}
export interface GroupNews {
  code: string;
  name: string;
  admin: boolean; // you are the admin
  from: string; // name of the admin
  joined: boolean;
  coming: boolean | null;
  plan: Plan | null;
  call: { at: number; room: string } | null;
}
export interface GroupView {
  code: string;
  name: string;
  admin: boolean;
  joined: boolean;
  plan: Plan | null;
  call: { at: number; room: string } | null;
  members: { id: string; name: string; me: boolean; admin: boolean; joined: boolean; coming: boolean | null; here: boolean }[];
}
/** Somebody you asked, who asked you, or a friend. A streak is only between the two of you. */
export interface Friend {
  phone: string;
  name: string;
  handle: string;
  here: boolean;
  state: 'waiting' | 'asks' | 'yes' | 'blocked'; // waiting = you asked, asks = they asked
  days: number;
  sent: boolean; // you sent something today
  got: boolean; // they did, for the same day
  shows: boolean; // you let them watch your workouts
  live: Live | null; // they let you watch, and they are in a workout right now
  cheer: { at: number; line: number } | null; // the last one they sent you
  sleeps: boolean; // a day was missed. It goes on when both send again
  send: { id: string; at: number; scene: string; own: boolean; did: string; minutes: number; seen: boolean } | null; // what they sent, for 24 hours
}
export interface Inbox {
  asks: Ask[];
  friends: Friend[];
  groups: GroupNews[];
}
export interface Post {
  id: string;
  who: string;
  text: string;
  scene: string; // the photo behind it
  at: number;
  mine: boolean;
  near: boolean; // somebody you moved with, or from your group
}
export interface FeedPage {
  posts: Post[];
  lonely: number; // how far the lists were read, see convex/wall.ts
  all: number;
  end: boolean;
}

/** The line to the server: call a function, or follow the answer of a query. live.ts is the internet, local.ts is this browser. */
export interface Wire {
  live: boolean; // true = works between two phones
  online(): boolean;
  now(): number; // the shared clock
  run<T>(fn: string, args: object): Promise<T>;
  read<T>(fn: string, args: object): Promise<T>; // the answer of a query, once
  follow<T>(fn: string, args: object, got: (value: T) => void): () => void;
}

// each tab is its own person while there is no server, so two tabs can try it out
const keyStore = () => (import.meta.env.VITE_CONVEX_URL ? localStorage : sessionStorage);
/** This phone's own secret. It goes to the server only, others never see it. */
export function deviceKey(): string {
  const make = () => crypto.randomUUID();
  try {
    const store = keyStore();
    let key = store.getItem('even-key');
    if (!key) store.setItem('even-key', (key = make()));
    return key;
  } catch {
    return make();
  }
}
/** The next start of the app makes a new one: for the server this is another phone. */
export const dropKey = () => keyStore().removeItem('even-key');
