/* The line over the internet. Convex runs the functions in /convex and tells every phone when something changes. */
import { ConvexClient } from 'convex/browser';
import { makeFunctionReference } from 'convex/server';
import type { Wire } from './types';

export function liveWire(url: string): Wire {
  const convex = new ConvexClient(url);
  let offset = 0; // server clock minus phone clock

  /** Asks the server for the time, three times, and trusts the quickest answer. */
  const setClock = async () => {
    let best = Infinity;
    for (let i = 0; i < 3; i++) {
      const sent = Date.now();
      const server = (await convex.mutation(makeFunctionReference<'mutation'>('phones:time'), {})) as number;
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
    online: () => navigator.onLine && convex.connectionState().isWebSocketConnected,
    now: () => Date.now() + offset,
    async run(fn, args) {
      if (fn === 'rooms:join') await clock; // a start time is worth nothing without the right clock
      return convex.mutation(makeFunctionReference<'mutation'>(fn), args as Record<string, never>);
    },
    read: (fn, args) => convex.query(makeFunctionReference<'query'>(fn), args as Record<string, never>) as Promise<never>,
    follow: (fn, args, got) => convex.onUpdate(makeFunctionReference<'query'>(fn), args as Record<string, never>, (value) => got(value as never)),
  };
}
