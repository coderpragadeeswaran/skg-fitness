/* No server? Then the same functions from /convex run here, in the browser, and the tables lie in localStorage.
   So two windows of one browser can meet, and everything can be tried out before the server is set up. */
import type { Wire } from './types';

type Row = Record<string, unknown> & { _id: string; _creationTime: number };
type Tables = Record<string, Row[]>;
const PLACE = 'even-server';
const load = (): Tables => {
  try {
    return JSON.parse(localStorage.getItem(PLACE) ?? '{}') as Tables;
  } catch {
    return {};
  }
};

/** The small part of a Convex database that our functions use. */
function database(t: Tables) {
  const find = (id: string) => Object.values(t).flat().find((r) => r._id === id) ?? null;
  const some = (rows: Row[]) => ({
    withIndex(_name: string, where: (q: unknown) => unknown) {
      const want: ((r: Row) => boolean)[] = [];
      let by = ''; // a range also sorts by its field, like an index does
      const q = {
        eq: (field: string, value: unknown) => (want.push((r) => r[field] === value), q),
        lt: (field: string, value: number) => ((by = field), want.push((r) => (r[field] as number) < value), q),
        gt: (field: string, value: number) => ((by = field), want.push((r) => (r[field] as number) > value), q),
      };
      where(q);
      const found = rows.filter((r) => want.every((fits) => fits(r)));
      return some(by ? found.sort((a, b) => (a[by] as number) - (b[by] as number)) : found);
    },
    order: (way: string) => some(way === 'desc' ? [...rows].reverse() : rows),
    take: async (n: number) => structuredClone(rows.slice(0, n)),
    unique: async () => structuredClone(rows[0] ?? null),
  });
  return {
    query: (table: string) => some(t[table] ?? []),
    get: async (id: string) => structuredClone(find(id)),
    normalizeId: (table: string, id: string) => (t[table]?.some((r) => r._id === id) ? id : null),
    insert: async (table: string, row: object) => {
      const _id = table + '-' + crypto.randomUUID().slice(0, 8);
      const rows = (t[table] ??= []);
      rows.push({ ...structuredClone(row), _id, _creationTime: Math.max(Date.now(), (rows.at(-1)?._creationTime ?? 0) + 0.01) }); // never two at the same time
      return _id;
    },
    patch: async (id: string, part: object) => void Object.assign(find(id)!, structuredClone(part)),
    delete: async (id: string) => Object.values(t).forEach((rows) => rows.some((r) => r._id === id) && rows.splice(rows.findIndex((r) => r._id === id), 1)),
  };
}

const files = import.meta.glob(['../../convex/*.ts', '!../../convex/schema.ts'], { eager: true }) as Record<string, Record<string, unknown>>;
const functionOf = (name: string) => {
  const [file, fn] = name.split(':');
  return (files[`../../convex/${file}.ts`][fn] as { _handler: (ctx: unknown, args: object) => Promise<unknown> })._handler;
};
const changed = new EventTarget();

/** One after the other, also between windows, like on the real server. */
let line: Promise<unknown> = Promise.resolve();
const inTurn = <T>(job: () => Promise<T>): Promise<T> => {
  const next = navigator.locks ? navigator.locks.request(PLACE, job) : line.then(job);
  line = next.catch(() => {});
  return next as Promise<T>;
};

export const localWire: Wire = {
  live: false,
  now: Date.now,
  run: <T>(fn: string, args: object) =>
    inTurn(async () => {
      const t = load();
      const later = { runAfter: async () => null }; // deleting after 24 hours is for the real server
      const answer = (await functionOf(fn)({ db: database(t), scheduler: later }, args)) as T;
      try {
        localStorage.setItem(PLACE, JSON.stringify(t));
      } catch {
        /* private window: nothing is kept */
      }
      changed.dispatchEvent(new Event('change')); // this window. The others get a 'storage' event
      return answer;
    }),
  read: <T>(fn: string, args: object) => functionOf(fn)({ db: database(load()) }, args) as Promise<T>,
  follow<T>(fn: string, args: object, got: (value: T) => void) {
    let on = true;
    const look = () => void functionOf(fn)({ db: database(load()) }, args).then((value) => on && got(value as T));
    const news = (e: StorageEvent) => e.key === PLACE && look();
    look();
    window.addEventListener('storage', news);
    changed.addEventListener('change', look);
    return () => {
      on = false;
      window.removeEventListener('storage', news);
      changed.removeEventListener('change', look);
    };
  },
};
