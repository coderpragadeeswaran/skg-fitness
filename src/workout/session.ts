/* One running workout. It knows the time, the move, your version and the friend beside you.
   The picture (src/pieces/move) reads it on every frame, the voice and the beat listen to its events, React shows its state. */
import { Fig } from '../stage/figure';
import { versionsFor, type Family, type Motion, type Room, type Version } from './moves';
import { familiesFor, FIRST_REST, lengthOf, momentAt, MOVE, REST, type Minutes } from './plan';

export const BEAT = 3.2; // seconds for one down and up, the same for everybody

export interface Beside {
  name: string;
  note: string; // small words under the name, for example "7:10 today, sample"
}

export interface SessionOptions {
  minutes: Minutes;
  room: Room;
  levels: Partial<Record<Family, number>>;
  friend: Beside | null;
  /** Set when several phones move together: the shared start, in ms of the shared clock. */
  startsAt?: number;
  now?: () => number; // the shared clock
}

type Event = 'second' | 'frame' | 'pose' | 'rest' | 'go' | 'change' | 'end';
type Listener = (value?: number) => void;

export class Session {
  readonly minutes: Minutes;
  readonly room: Room;
  readonly friend: Beside | null;
  readonly together: boolean;
  levels: Partial<Record<Family, number>>;
  block = 0;
  resting = true;
  left = FIRST_REST;
  n = FIRST_REST; // whole seconds left, what people see
  paused = false;
  ended = false;
  beat = 0; // seconds of music since the start
  tone: (top: 'lit' | 'dim', low: 'lit' | 'dim') => void = () => {};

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
    this.levels = { ...o.levels };
    this.together = o.startsAt !== undefined;
    this.startsAt = o.startsAt;
    this.clock = o.now ?? Date.now;
  }

  // ------------------------------------------------------------ what the screens read
  get families() {
    return familiesFor(this.minutes);
  }
  get family(): Family {
    return this.families[this.block];
  }
  get versions(): Version[] {
    return versionsFor(this.family, this.room);
  }
  get level() {
    return Math.min(this.levels[this.family] ?? 0, this.versions.length - 1);
  }
  get move(): Version {
    return this.versions[this.level];
  }
  get restAll() {
    return this.block ? REST : FIRST_REST;
  }
  /** 0..1 of the 40 seconds. */
  get p() {
    return this.resting ? 0 : Math.min(1, 1 - this.left / MOVE);
  }
  /** Seconds into the whole workout, and how long it is. */
  get at() {
    return this.t;
  }
  get length() {
    return lengthOf(this.minutes);
  }
  /** The friend always shows the middle version. Who took which version stays private. */
  pose(who: 'me' | 'friend'): Motion {
    if (this.resting) return 'stand';
    if (who === 'me') return this.paused ? 'stand' : this.move.motion;
    const all = versionsFor(this.family, { quiet: false, standing: false, clothes: false });
    return all[Math.min(1, all.length - 1)].motion;
  }
  /** Where a motion is in its loop, 0..1. One clock for both, so you go down together. */
  t01(motion: Motion): number {
    const pace = motion === 'run' ? (this.move.pace ?? BEAT / 2) : Fig.duration(motion);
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
    if (this.startsAt !== undefined) this.t = Math.max(0, (this.clock() - this.startsAt) / 1000);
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
  /** Softer (-1) or stronger (+1). Nobody else sees it. */
  shift(by: -1 | 1) {
    const next = Math.min(this.versions.length - 1, Math.max(0, this.level + by));
    if (next === this.level) return;
    this.levels = { ...this.levels, [this.family]: next };
    this.tell('pose');
    this.tell('change');
  }

  private advance(now: number) {
    const step = Math.min(1, (now - this.last) / 1000);
    this.last = now;
    if (this.startsAt !== undefined) this.t = Math.max(0, (this.clock() - this.startsAt) / 1000);
    else if (!this.paused) this.t += step;
    if (!this.paused || this.together) this.beat = this.t;

    const m = momentAt(this.minutes, this.t);
    this.left = m.left;
    if (m.done) {
      this.ended = true;
      this.tell('end');
      return;
    }
    if (m.block !== this.block || m.resting !== this.resting) {
      this.block = m.block;
      this.resting = m.resting;
      this.tell('pose');
      this.tell(m.resting ? 'rest' : 'go');
      this.tell('change');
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
