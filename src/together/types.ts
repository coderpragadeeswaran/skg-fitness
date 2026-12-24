/* Moving together. Two services speak this language:
   live.ts   the real one, over the internet (Convex)
   local.ts  for two windows of one browser, when no server is set up. So the app always works. */
import type { Minutes } from '../workout/plan';

export interface Person {
  id: string;
  name: string;
  me: boolean;
  here: boolean; // heard from in the last half minute
  resting: boolean;
  done: boolean;
}
export interface Run {
  name: string;
  at: number; // when they finished this workout
}
export interface RoomView {
  code: string;
  minutes: Minutes;
  host: string;
  startsAt: number | null; // ms of the shared clock
  people: Person[];
  runs: Run[]; // people who did this workout earlier: you can still go with them
}
export interface Post {
  id: string;
  who: string;
  city: string;
  text: string;
  at: number;
  mine: boolean;
}

export interface Together {
  live: boolean; // true = works between two phones
  now(): number; // the shared clock
  create(minutes: Minutes, name: string): Promise<string>;
  join(code: string, name: string): Promise<void>;
  watch(code: string, fn: (room: RoomView | null) => void): () => void;
  begin(code: string): Promise<void>;
  tell(code: string, state: { resting?: boolean; done?: boolean }): Promise<void>;
  posts(fn: (posts: Post[]) => void): () => void;
  post(text: string, name: string): Promise<void>;
  cheer(id: string): Promise<void>;
  report(id: string): Promise<void>;
  takeDown(id: string): Promise<void>;
}

/** Seconds between "Start together" and the first second, so that everybody hears it. */
export const LEAD = 6;
/** Five letters without the ones that look alike. */
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (n) => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[n % 31]).join('');
/** This phone's own secret. It never leaves the service, others only see the name. */
export function deviceKey(): string {
  const make = () => crypto.randomUUID();
  try {
    // each tab is its own person while there is no server, so two tabs can try it out
    const store = import.meta.env.VITE_CONVEX_URL ? localStorage : sessionStorage;
    let key = store.getItem('even-key');
    if (!key) store.setItem('even-key', (key = make()));
    return key;
  } catch {
    return make();
  }
}
