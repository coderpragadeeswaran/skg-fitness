/* One running workout. It knows the time, the move, your version and the friend beside you.
   The picture (src/pieces/move) reads it on every frame, the voice and the beat listen to its events, React shows its state. */
import { STOP } from '../../convex/meeting';
import { Fig } from '../stage/figure';
import { moveNamed, versionsFor, type Family, type Motion, type Room, type Version } from './moves';
import { FIRST_REST, lengthOf, momentAt, partsFor, type Activity, type Minutes, type Moment } from './plan';

export const BEAT = 3.2; // seconds for one down and up, the same for everybody

export interface Beside {
  name: string;
  note: string; // small words under the name, for example "did it at 07:10"
  activity?: Activity; // when it is not the same as yours
}

export interface SessionOptions {
  minutes: Minutes;
  room: Room;
  levels: Partial<Record<Family, number>>;
  friend: Beside | null;
  activity?: Activity;
  /** Set when several phones move together: the shared start, in ms of the shared clock. */
  startsAt?: number;
  now?: () => number; // the shared clock
}

/* second  the number changes      pose   a body does something else   shift  you took another version
   breath  both stand still, seconds left
   rest    breathe, a move ended   go     a move begins                next   the next part, without a break (walk, ride) */
type Event = 'second' | 'frame' | 'pose' | 'shift' | 'rest' | 'go' | 'next' | 'change' | 'breath' | 'end';
type Listener = (value?: number) => void;
/** What the server tells about a friend who shares a workout (convex/live.ts). */
type Watched = { t: number; at: number; still: boolean; paused: boolean; move: string };

export class Session {
  readonly minutes: Minutes;
  readonly room: Room;
  readonly friend: Beside | null;
  readonly activity: Activity;
  readonly together: boolean;
  levels: Partial<Record<Family, number>>;
  block = 0;
  resting = true;
  left = FIRST_REST;
  n = FIRST_REST; // whole seconds left, what people see
  paused = false;
  ended = false;
  beat = 0; // seconds of music since the start
  /** "Breathe with me": moments of the shared clock from which it stands still for ten seconds, for both. */
  pauses: number[] = [];
  breath = 0; // seconds left of such a stop
  tone: (top: 'lit' | 'dim', low: 'lit' | 'dim') => void = () => {};

  private friendRests = false;
  private watched: Watched | null = null; // this is the workout of a friend, seen from outside
  private parts;
  private theirs: Moment | null = null; // the friend does something else
  private t = 0; // seconds into the workout
  private last = 0;
  private frame = 0;
  private drew = 0;
  private hear = new Map<Event, Set<Listener>>();
  private clock: () => number;
  private startsAt?: number;

  constructor(o: SessionOptions) {
    this.minutes = o.minutes;
    this.room = o.room;
    this.friend = o.friend;
    this.activity = o.activity ?? 'home';
    this.parts = partsFor(o.minutes, this.activity);
    this.levels = { ...o.levels };
    this.together = o.startsAt !== undefined;
    this.startsAt = o.startsAt;
    this.clock = o.now ?? Date.now;
  }

  // ------------------------------------------------------------ what the screens read
  get families() {
    return this.parts.map((p) => p.family);
  }
  get family(): Family {
    return this.parts[this.block].family;
  }
  get versions(): Version[] {
    return versionsFor(this.family, this.room);
  }
  get level() {
    return Math.min(this.levels[this.family] ?? 0, this.versions.length - 1);
  }
  /** What Easier and Harder change. On a walk that is always the quick minute: walk it, or jog. */
  get dial(): Family {
    return this.activity === 'walk' ? 'pace' : this.family;
  }
  get softest() {
    return !(this.levels[this.dial] ?? 0);
  }
  get strongest() {
    return (this.levels[this.dial] ?? 0) >= versionsFor(this.dial, this.room).length - 1;
  }
  get move(): Version {
    return (this.watched && moveNamed(this.watched.move)) || this.versions[this.level];
  }
  get restAll() {
    return this.parts[this.block].rest;
  }
  /** 0..1 of this part. */
  get p() {
    return this.resting ? 0 : Math.min(1, 1 - this.left / this.parts[this.block].long);
  }
  /** Seconds into the whole workout, and how long it is. */
  get at() {
    return this.t;
  }
  get length() {
    return lengthOf(this.minutes, this.activity);
  }
  /** The friend always shows the middle version. Who took which version stays private. */
  pose(who: 'me' | 'friend'): Motion {
    const own = who === 'friend' && this.friend?.activity;
    const at = own ? (this.theirs ?? momentAt(this.minutes, this.t, own)) : this;
    if (at.resting || this.breath || this.watched?.still || (who === 'friend' && this.friendRests)) return 'stand';
    if (who === 'me') return this.paused ? 'stand' : this.move.motion;
    const family = own ? partsFor(this.minutes, own)[at.block].family : this.family;
    const all = versionsFor(family, { quiet: false, standing: false, clothes: false });
    return all[family === 'pace' ? 0 : Math.min(1, all.length - 1)].motion;
  }
  /** Nobody looks at a figure on a bike. So there is none for somebody who rides. */
  drawn(who: 'me' | 'friend') {
    return (who === 'friend' && this.friend?.activity ? this.friend.activity : this.activity) !== 'ride';
  }
  /** Where a motion is in its loop, 0..1. One clock for both, so you go down together. */
  t01(motion: Motion): number {
    const own = this.move.motion === motion ? this.move.pace : undefined;
    const pace = own ?? (motion === 'run' ? BEAT / 2 : Fig.duration(motion));
    return (this.beat / pace) % 1;
  }
  down(): number {
    return 0.5 - 0.5 * Math.cos((this.beat / BEAT) * 2 * Math.PI);
  }

  // ------------------------------------------------------------ events
  on(event: Event, fn: Listener): () => void {
    if (!this.hear.has(event)) this.hear.set(event, new Set());
    this.hear.get(event)!.add(fn);
    return () => this.hear.get(event)?.delete(fn);
  }
  private tell(event: Event, value?: number) {
    [...(this.hear.get(event) ?? [])].forEach((fn) => fn(value));
  }

  // ------------------------------------------------------------ what a person can do
  start() {
    this.last = performance.now();
    if (this.startsAt !== undefined) this.t = this.since(this.startsAt);
    const step = (now: number) => {
      if (this.ended) return;
      this.advance(now);
      if (!this.ended) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }
  stop() {
    this.ended = true;
    cancelAnimationFrame(this.frame);
  }
  /** Shows the workout of a friend: the server says a word when something changes, in between it counts on. */
  watch(friend: Watched) {
    this.watched = friend;
    this.paused = friend.paused;
    this.tell('pose');
    this.tell('change');
  }
  /** Jumps to a second of the workout. Only for trying things out. */
  skipTo(second: number) {
    this.t = second;
  }
  /** Alone the clock waits for you. Together it goes on, the friend keeps your place and you come back in. */
  pause(on = !this.paused) {
    this.paused = on;
    this.tell('pose');
    this.tell('change');
  }
  /** The friend stopped, left or is offline: their figure stands still until they go on. */
  friendStops(on: boolean) {
    if (on === this.friendRests) return;
    this.friendRests = on;
    this.tell('pose');
  }
  /** Softer (-1) or stronger (+1). Nobody else sees it. */
  shift(by: -1 | 1) {
    const most = versionsFor(this.dial, this.room).length - 1;
    const now = Math.min(this.levels[this.dial] ?? 0, most);
    const next = Math.min(most, Math.max(0, now + by));
    if (next === now) return;
    this.levels = { ...this.levels, [this.dial]: next };
    this.tell('pose');
    this.tell('shift');
    this.tell('change');
  }

  /** The versions of this part that are not far from yours. The friend may choose one of them for you. */
  near(): string[] {
    return this.versions.filter((_, i) => Math.abs(i - this.level) <= 1).map((v) => v.name);
  }
  /** The friend chose this one. */
  take(name: string): boolean {
    const at = this.versions.findIndex((v) => v.name === name);
    if (at < 0) return false;
    this.levels = { ...this.levels, [this.family]: at };
    this.tell('pose');
    this.tell('change');
    return true;
  }

  /** Seconds since the shared start, without the moments in which both stood still. */
  private since(start: number) {
    const now = this.clock();
    const stood = this.pauses.reduce((sum, at) => sum + Math.min(STOP, Math.max(0, now - at)), 0);
    return Math.max(0, (now - start - stood) / 1000);
  }
  private advance(now: number) {
    const step = Math.min(1, (now - this.last) / 1000);
    this.last = now;
    if (this.watched) this.t = this.watched.t + (this.watched.still ? 0 : Math.max(0, this.clock() - this.watched.at) / 1000);
    else if (this.startsAt !== undefined) this.t = this.since(this.startsAt);
    else if (!this.paused) this.t += step;
    if (!this.paused || this.together) this.beat = this.t;

    const stop = this.pauses.find((at) => this.clock() >= at && this.clock() < at + STOP);
    const breath = stop === undefined ? 0 : Math.ceil((stop + STOP - this.clock()) / 1000);
    if (breath !== this.breath) {
      const edge = !breath || !this.breath;
      this.breath = breath;
      if (edge) this.tell('pose');
      this.tell('breath', breath);
      this.tell('change');
    }
    const m = momentAt(this.minutes, this.t, this.activity);
    this.left = m.left;
    if (m.done) {
      this.ended = true;
      this.tell('end');
      return;
    }
    if (m.block !== this.block || m.resting !== this.resting) {
      const flows = !m.resting && !this.resting; // the next part of the way
      this.block = m.block;
      this.resting = m.resting;
      this.tell('pose');
      this.tell(m.resting ? 'rest' : flows ? 'next' : 'go');
      this.tell('change');
    }
    if (this.friend?.activity) {
      const f = momentAt(this.minutes, this.t, this.friend.activity);
      const same = this.theirs?.block === f.block && this.theirs.resting === f.resting;
      this.theirs = f;
      if (!same) this.tell('pose');
    }
    const n = Math.max(1, Math.ceil(m.left));
    if (n !== this.n) {
      this.n = n;
      this.tell('second', n);
    }
    if (now - this.drew > 28) {
      this.drew = now;
      this.tell('frame', now / 1000);
    }
  }
}
