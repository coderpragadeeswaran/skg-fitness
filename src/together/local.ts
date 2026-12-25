/* The same functions from /convex, run here in the browser. Two things use that:
   localWire     no server set up? Then the tables lie in localStorage, and two windows of one browser can meet
   practice.ts   the meeting with a practice friend, with tables that are gone when it is over */
import type { Wire } from './types';

type Row = Record<string, unknown> & { _id: string; _creationTime: number };
export type Tables = Record<string, Row[]>;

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
type Call = [fn: string, args: object];

/** Where the tables lie, and who hears when they change. */
interface Shelf {
  load(): Tables;
  save(tables: Tables): void;
  inTurn<T>(job: () => Promise<T>): Promise<T>; // one after the other, like on the real server
  listen(look: () => void): () => void;
}
/** One after the other, inside this window. */
export function oneByOne() {
  let line: Promise<unknown> = Promise.resolve();
  return <T>(job: () => Promise<T>): Promise<T> => {
    const next = line.then(job);
    line = next.catch(() => {});
    return next;
  };
}
/** A server in the browser. `runAll` runs several calls as one step: nobody sees what is between them. */
export function browserWire(shelf: Shelf): Wire & { runAll(calls: Call[]): Promise<unknown> } {
  const later = { runAfter: async () => null }; // deleting after 24 hours is for the real server
  const runAll = (calls: Call[]) =>
    shelf.inTurn(async () => {
      const t = shelf.load();
      let answer: unknown;
      for (const [fn, args] of calls) answer = await functionOf(fn)({ db: database(t), scheduler: later }, args);
      shelf.save(t);
      return answer;
    });
  const read = <T>(fn: string, args: object) => functionOf(fn)({ db: database(shelf.load()) }, args) as Promise<T>;
  return {
    live: false,
    online: () => true,
    now: Date.now,
    runAll,
    run: <T>(fn: string, args: object) => runAll([[fn, args]]) as Promise<T>,
    read,
    follow<T>(fn: string, args: object, got: (value: T) => void) {
      let on = true;
      const look = () => void read<T>(fn, args).then((value) => on && got(value));
      const off = shelf.listen(look);
      look();
      return () => {
        on = false;
        off();
      };
    },
  };
}

const PLACE = 'even-server';
const changed = new EventTarget();
const here = oneByOne();
export const localWire: Wire = browserWire({
  load() {
    try {
      return JSON.parse(localStorage.getItem(PLACE) ?? '{}') as Tables;
    } catch {
      return {};
    }
  },
  save(tables) {
    try {
      localStorage.setItem(PLACE, JSON.stringify(tables));
    } catch {
      /* private window: nothing is kept */
    }
    changed.dispatchEvent(new Event('change')); // this window. The others get a 'storage' event
  },
  inTurn: <T>(job: () => Promise<T>) => (navigator.locks ? (navigator.locks.request(PLACE, job) as Promise<T>) : here(job)), // also between windows
  listen(look) {
    const news = (e: StorageEvent) => e.key === PLACE && look();
    window.addEventListener('storage', news);
    changed.addEventListener('change', look);
    return () => {
      window.removeEventListener('storage', news);
      changed.removeEventListener('change', look);
    };
  },
});
