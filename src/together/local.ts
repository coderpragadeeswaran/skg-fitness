/* Moving together without a server: two windows of the same browser share rooms through localStorage. */
import { deviceKey, LEAD, newCode, type Post, type RoomView, type Together } from './types';
import type { Minutes } from '../workout/plan';

interface Saved {
  code: string;
  minutes: Minutes;
  host: string;
  startsAt: number | null;
  people: Record<string, { name: string; seen: number; resting: boolean; done: boolean }>;
  runs: { name: string; at: number; key: string }[];
}
const me = deviceKey();
const read = <T,>(key: string, back: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '') as T;
  } catch {
    return back;
  }
};
const changed = new EventTarget();
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private window: it still works in this one */
  }
  changed.dispatchEvent(new Event('change')); // this window; other windows get a 'storage' event
};
const roomKey = (code: string) => 'even-room-' + code;
const edit = (code: string, fn: (room: Saved) => void) => {
  const room = read<Saved | null>(roomKey(code), null);
  if (!room) return;
  fn(room);
  write(roomKey(code), room);
};
const listen = (fn: () => void) => {
  fn();
  const timer = setInterval(fn, 2000);
  window.addEventListener('storage', fn);
  changed.addEventListener('change', fn);
  return () => {
    clearInterval(timer);
    window.removeEventListener('storage', fn);
    changed.removeEventListener('change', fn);
  };
};
const minePosts = () => read<Post[]>('even-posts', []);

export const local: Together = {
  live: false,
  now: Date.now,
  async create(minutes, name) {
    const code = newCode();
    const room: Saved = { code, minutes, host: name, startsAt: null, people: {}, runs: [] };
    write(roomKey(code), room);
    return code;
  },
  async join(code, name) {
    edit(code, (r) => {
      r.people[me] = { name, seen: Date.now(), resting: false, done: false };
    });
  },
  watch(code, fn) {
    const beat = setInterval(() => edit(code, (r) => r.people[me] && (r.people[me].seen = Date.now())), 8000);
    const off = listen(() => {
      const r = read<Saved | null>(roomKey(code), null);
      const view: RoomView | null = r && {
        ...r,
        people: Object.entries(r.people).map(([key, p]) => ({ id: key.slice(0, 8), name: p.name, me: key === me, here: Date.now() - p.seen < 25_000, resting: p.resting, done: p.done })),
        runs: r.runs.filter((x) => x.key !== me).map(({ name, at }) => ({ name, at })),
      };
      fn(view);
    });
    return () => {
      clearInterval(beat);
      off();
    };
  },
  async begin(code) {
    edit(code, (r) => {
      r.startsAt = Date.now() + LEAD * 1000;
      Object.values(r.people).forEach((p) => (p.done = p.resting = false));
    });
  },
  async tell(code, state) {
    edit(code, (r) => {
      const p = r.people[me];
      if (!p) return;
      Object.assign(p, state, { seen: Date.now() });
      if (state.done) r.runs = [...r.runs.filter((x) => x.key !== me), { name: p.name, at: Date.now(), key: me }];
    });
  },
  posts: (fn) => listen(() => fn(minePosts())),
  async post(text, name) {
    write('even-posts', [...minePosts(), { id: 'own' + Date.now(), who: name || 'You', city: '', text, at: Date.now(), mine: true }]);
  },
  async cheer() {},
  async report() {},
  async takeDown(id) {
    write('even-posts', minePosts().filter((p) => p.id !== id));
  },
};
