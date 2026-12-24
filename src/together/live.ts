/* Moving together over the internet. Convex keeps the rooms and the wall and tells every phone when something changes.
   The functions that run on the server are in /convex. */
import { ConvexClient } from 'convex/browser';
import { anyApi } from 'convex/server';
import { deviceKey, type Post, type RoomView, type Together } from './types';

export function liveTogether(url: string): Together {
  const convex = new ConvexClient(url);
  const { rooms, wall } = anyApi;
  const key = deviceKey();
  let offset = 0; // server clock minus phone clock
  const now = () => Date.now() + offset;

  /** Asks the server for the time, three times, and trusts the quickest answer. */
  const setClock = async () => {
    let best = Infinity;
    for (let i = 0; i < 3; i++) {
      const sent = Date.now();
      const server: number = await convex.mutation(rooms.time, {});
      const trip = Date.now() - sent;
      if (trip < best) {
        best = trip;
        offset = server + trip / 2 - Date.now();
      }
    }
  };
  const clock = setClock().catch(() => {});

  return {
    live: true,
    now,
    create: (minutes, name) => convex.mutation(rooms.create, { minutes, name }),
    async join(code, name) {
      await clock;
      await convex.mutation(rooms.join, { code, name, key });
    },
    watch(code, fn) {
      let last: (Omit<RoomView, 'people'> & { people: (Omit<RoomView['people'][number], 'here'> & { seen: number })[] }) | null = null;
      const show = () => fn(last && { ...last, people: last.people.map(({ seen, ...p }) => ({ ...p, here: now() - seen < 30_000 })) });
      const off = convex.onUpdate(rooms.view, { code, key }, (room) => {
        last = room;
        show();
      });
      const beat = setInterval(() => {
        void convex.mutation(rooms.tell, { code, key });
        show();
      }, 12_000);
      return () => {
        clearInterval(beat);
        off();
      };
    },
    async begin(code) {
      await convex.mutation(rooms.begin, { code, key });
    },
    async tell(code, state) {
      await convex.mutation(rooms.tell, { code, key, ...state });
    },
    posts: (fn) => convex.onUpdate(wall.list, { key }, (posts: Post[]) => fn(posts)),
    async post(text, name) {
      await convex.mutation(wall.add, { text, name, key });
    },
    async cheer(id) {
      await convex.mutation(wall.cheer, { id, key });
    },
    async report(id) {
      await convex.mutation(wall.report, { id, key });
    },
    async takeDown(id) {
      await convex.mutation(wall.takeDown, { id, key });
    },
  };
}
