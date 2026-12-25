/* Everything the pages can do together with others. Each line is one function on the server (/convex). */
import type { Minutes } from '../workout/plan';
import { liveWire } from './live';
import { localWire } from './local';
import { closePractice, isPractice, openPractice, practiceWire, usePractice } from './practice';
import { deviceKey, dropKey, type Activity, type Ask, type FeedPage, type Friend, type GroupView, type Found, type Inbox, type LiveNow, type Person, type Pick, type RoomView } from './types';
export * from './types';

const url = import.meta.env.VITE_CONVEX_URL as string | undefined;
const wire = url ? liveWire(url) : localWire;
const key = deviceKey();
const { read } = wire;
/** A room with a practice friend is in this window, everything else on the server. */
const wireFor = (args: object) => (isPractice((args as { code?: string }).code ?? '') ? practiceWire : wire);
const run = <T>(fn: string, args: object) => wireFor(args).run<T>(fn, args);
const now = () => (usePractice.getState().friend ? practiceWire : wire).now();

const BEAT = 5_000; // ms between two "I am here" in a room
const QUIET = 14_000; // no sign for so long: away
const AWAY = 50_000; // the same for the whole app, where the sign comes every 20 seconds
const zone = () => -new Date().getTimezoneOffset(); // minutes ahead of London time
type Seen<T> = Omit<T, 'here'> & { seen: number };
const here = <T extends { here: boolean }>(one: Seen<T>, limit: number) => ({ ...one, here: now() - one.seen < limit }) as unknown as T;

/** Follows a query and looks again every few seconds, because "here" ends by itself when somebody goes quiet. */
function followHere<V, T>(fn: string, args: object, make: (value: V) => T, got: (value: T | null) => void, every: number) {
  let last: V | null | undefined;
  const show = () => last !== undefined && got(last && make(last));
  const off = wireFor(args).follow<V | null>(fn, args, (value) => {
    last = value;
    show();
  });
  const timer = setInterval(show, every);
  return () => {
    clearInterval(timer);
    off();
  };
}

export const together = {
  live: wire.live,
  now,

  // ------------------------------------------------------------ rooms and the meeting
  create: (minutes: Minutes) => run<string>('rooms:create', { minutes }),
  join: (code: string, name: string) => run<void>('rooms:join', { code, key, name }),
  leave: async (code: string) => (isPractice(code) ? closePractice() : run<void>('rooms:leave', { code, key })),
  /** The room with a practice friend. The friend is asked, says yes and comes, like a real one. */
  practice: (friend: Parameters<typeof openPractice>[0], minutes: Minutes) => openPractice(friend, minutes, key),
  pick: (code: string, pick: Pick, round: number) => run<void>('rooms:choose', { code, key, pick, round }),
  stay: (code: string, round: number) => run<void>('rooms:stay', { code, key, round }),
  ready: (code: string, round: number) => run<void>('rooms:ready', { code, key, round }),
  minutes: (code: string, minutes: Minutes) => run<void>('rooms:minutes', { code, key, minutes }),
  hop: (code: string) => run<void>('rooms:hop', { code, key }),
  go: (code: string) => run<void>('rooms:go', { code, key }),
  breathe: (code: string) => run<void>('rooms:breathe', { code, key }),
  offer: (code: string, block: number, moves: string[]) => run<void>('rooms:offer', { code, key, block, moves }),
  give: (code: string, move: string) => run<void>('rooms:give', { code, key, move }),
  /** One of the ready sentences to somebody who stopped. */
  say: (code: string, to: string, line: number) => run<void>('rooms:say', { code, key, to, line }),
  /** Everybody you started a workout with, also from before. */
  met: () => read<{ id: string; name: string; room: string; at: number }[]>('rooms:met', { key }),
  five: (code: string) => run<void>('rooms:five', { code, key }),
  tell: (code: string, state: { resting?: boolean; done?: boolean }) => run<void>('rooms:tell', { code, key, ...state }),
  watch(code: string, got: (room: RoomView | null) => void) {
    const beat = setInterval(() => void run('rooms:tell', { code, key }).catch(() => {}), BEAT);
    const off = followHere<Omit<RoomView, 'people'> & { people: Seen<Person>[] }, RoomView>('rooms:view', { code, key }, (r) => ({ ...r, people: r.people.map((p) => here<Person>(p, QUIET)) }), got, 3000);
    return () => {
      clearInterval(beat);
      off();
    };
  },

  // ------------------------------------------------------------ requests, and what waits for you
  hello: (name: string, adult: boolean, listed: boolean) => run<void>('phones:hello', { key, name, adult, listed, zone: zone() }),
  /** Deletes everything the server has of this phone. Throws when the server does not answer. */
  async forget() {
    if (!wire.online()) throw new Error('No connection');
    const late = new Promise<never>((_, no) => setTimeout(() => no(new Error('No answer')), 20_000));
    const all = async () => {
      while (!(await run<boolean>('forget:forget', { key })));
    };
    await Promise.race([all(), late]);
    dropKey();
  },
  /** Which of these usernames nobody else has. */
  free: (handles: string[]) => read<string[]>('phones:free', { key, handles }),
  /** Takes a username. false = somebody was quicker. */
  claim: (handle: string, name: string) => run<boolean>('phones:claim', { key, handle, name }),
  find: (handle: string) => read<Found | null>('phones:find', { key, handle }),
  online: () => read<Found[]>('phones:online', { key }).then((list) => list.filter((p) => now() - p.seen < AWAY)),
  ask: (to: { post?: string; phone?: string }, minutes: Minutes, name: string) => run<{ code: string; why?: 'no' | 'many' }>('asks:ask', { key, name, minutes, ...to }),
  answer: (id: string, say: 'yes' | 'later' | 'no' | 'gone') => run<void>('asks:answer', { key, id, say }),
  inbox: (got: (inbox: Inbox | null) => void) =>
    followHere<{ asks: Seen<Ask>[]; friends: Seen<Friend>[]; groups: Inbox['groups'] }, Inbox>(
      'asks:inbox',
      { key },
      (i) => ({ ...i, asks: i.asks.map((a) => here<Ask>(a, AWAY)), friends: i.friends.map((f) => here<Friend>(f, AWAY)) }),
      got,
      10_000,
    ),

  // ------------------------------------------------------------ friends and streaks
  friend: {
    add: (phone: string, name: string) => run<void>('friends:add', { key, name, phone }),
    remove: (phone: string) => run<void>('friends:remove', { key, phone }),
    block: (phone: string) => run<void>('friends:block', { key, phone }),
    /** Says how many got it. picture = your own one as text, else one of the app's photos (scene). */
    send: (phones: string[], what: { scene: string; picture?: string; did: string; minutes: number }, name: string) => run<number>('friends:send', { key, name, phones, ...what, zone: zone() }),
    seen: (id: string) => run<void>('friends:seen', { key, id }),
    picture: (id: string) => read<string | null>('friends:picture', { key, id }),
  },

  // ------------------------------------------------------------ live sharing
  sharing: {
    share: (phone: string, on: boolean) => run<void>('live:share', { key, phone, on }),
    stop: () => run<void>('live:stop', { key }),
    say: (now: LiveNow | null) => run<void>('live:say', { key, now }),
    cheer: (phone: string, line: number) => run<void>('live:cheer', { key, phone, line }),
  },

  // ------------------------------------------------------------ groups
  group: {
    create: (title: string, name: string) => run<string>('groups:create', { key, name, title }),
    invite: (code: string, phones: string[]) => run<void>('groups:invite', { key, code, phones }),
    join: (code: string, name: string) => run<void>('groups:join', { key, code, name }),
    leave: (code: string) => run<void>('groups:leave', { key, code }),
    remove: (code: string, phone: string) => run<void>('groups:remove', { key, code, phone }),
    plan: (code: string, plan: { at: number; text: string; activity: Activity; minutes: Minutes }) => run<void>('groups:plan', { key, code, ...plan }),
    coming: (code: string, yes: boolean) => run<void>('groups:coming', { key, code, yes }),
    call: (code: string, activity: Activity, minutes: Minutes) => run<string>('groups:call', { key, code, activity, minutes }),
    watch: (code: string, got: (group: GroupView | null) => void) =>
      followHere<Omit<GroupView, 'members'> & { members: Seen<GroupView['members'][number]>[] }, GroupView>('groups:view', { key, code }, (g) => ({ ...g, members: g.members.map((m) => here<GroupView['members'][number]>(m, AWAY)) }), got, 10_000),
  },

  // ------------------------------------------------------------ the wall
  /** Ten posts. The next ten: give back the last page. phones = people you moved with. */
  feed: (phones: string[], last?: FeedPage) => read<FeedPage>('wall:feed', { key, phones, lonely: last?.lonely ?? null, all: last?.all ?? null }),
  post: (text: string, name: string, scene: string) => run<string>('wall:add', { text, name, key, scene }),
  cheer: (id: string) => run<void>('wall:cheer', { id, key }),
  report: (id: string) => run<void>('wall:report', { id, key }),
  takeDown: (id: string) => run<void>('wall:takeDown', { id, key }),
};
