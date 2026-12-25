/* What the app remembers about this person. It stays on this phone (localStorage), nobody has to sign in. */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { NO_LIMITS, type Family, type Room } from '../workout/moves';
import type { Activity, Minutes } from '../workout/plan';
import { CHOICES, START, known, type ChoiceKey, type Choices } from './choices';
import { apply, openPart, type About } from './questions';
import { trial } from './trial';
import { afterWorkout, dayOf, daysBetween, firstPlan, flow, later, tapDay, type Day } from './week';

export interface Done {
  at: number; // ms
  day: Day;
  minutes: number;
  what: string;
  with?: string;
  levels: Partial<Record<Family, number>>;
}
export interface Friend {
  id: string; // the public id of their phone
  name: string;
  room: string; // the last room you had together
  at: number;
}

interface State {
  name: string;
  handle: string; // the username, like praga45
  wish: string; // a username picked without internet. It is asked for later (inbox.ts)
  setup: 'new' | 'name' | 'done'; // the first questions: all are open, only the username is, or done
  about: About; // the answers
  choices: Choices;
  minutes: Minutes;
  activity: Activity;
  adult: boolean; // said once that they are 18 or over, asked before the first stranger
  listed: boolean; // stands in the list of who is here now. Only after a yes to exactly that
  room: Room;
  levels: Partial<Record<Family, number>>;
  muted: boolean;
  plan: Day[];
  moved: boolean; // the plan slid since the last visit
  log: Done[];
  friends: Friend[];
  visits: number;
  greatDay: Day; // the last day with words of a great
  factDay: Day; // the last day with a fact
  factNo: number;

  visit(): void;
  setName(name: string): void;
  /** One answer of the first questions, and what it changes. */
  answer(part: About): void;
  choose(key: ChoiceKey, value: string): void;
  set(part: Partial<Pick<State, 'minutes' | 'activity' | 'adult' | 'listed' | 'room' | 'levels' | 'muted' | 'greatDay' | 'factDay' | 'factNo' | 'handle' | 'wish' | 'setup'>>): void;
  finish(done: Omit<Done, 'at' | 'day'>): void;
  notToday(): void;
  /** A tap on a day of the week. false = it is the last one and stays. */
  tapDay(day: Day): boolean;
  meet(friend: Friend): void;
  /** People the server knows you moved with. Who is here already stays as they are. */
  recall(met: Friend[]): void;
  forget(): void;
}

const fresh = () => ({
  name: '',
  handle: '',
  wish: '',
  setup: 'new' as State['setup'],
  about: {} as About,
  choices: START,
  minutes: 10 as Minutes,
  activity: 'home' as Activity,
  adult: false,
  listed: false,
  room: NO_LIMITS,
  levels: {},
  muted: false,
  plan: firstPlan(dayOf(new Date())),
  moved: false,
  log: [] as Done[],
  friends: [] as Friend[],
  visits: 0,
  greatDay: '',
  factDay: '',
  factNo: Math.floor(Math.random() * 100),
});

export const today = () => dayOf(new Date());

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...fresh(),
      visit: () =>
        set((s) => {
          const plan = flow(s.plan, today(), s.log.some((d) => d.day === today()), s.about.days);
          return { visits: s.visits + 1, plan, moved: plan[0] !== s.plan[0] };
        }),
      setName: (name) => set({ name }),
      answer: (part) =>
        set((s) => {
          const about = { ...s.about, ...part };
          const id = Object.keys(part)[0] as keyof About;
          if (JSON.stringify(about[id]) === JSON.stringify(s.about[id])) return {}; // the same answer again changes nothing
          if (id === 'level') {
            delete about.start; // that question is another one now, and its old answer means nothing any more
            if (s.setup === 'done') about.startLater = true; // only the first visit has to answer it
          }
          const { levels, room, choices, days, ...rest } = apply(id, about);
          return {
            about,
            ...rest,
            levels: { ...s.levels, ...levels },
            room: { ...s.room, ...room },
            choices: { ...s.choices, ...choices },
            ...(days ? { plan: flow(firstPlan(today(), days), today(), s.log.some((d) => d.day === today()), days) } : {}),
          };
        }),
      choose: (key, value) => set((s) => ({ choices: { ...s.choices, [key]: value } })),
      set: (part) => set(part),
      finish: (done) =>
        set((s) => {
          const day = today();
          const first = !s.log.some((d) => d.day === day);
          return { log: [...s.log, { ...done, at: Date.now(), day }], levels: { ...s.levels, ...done.levels }, plan: first ? afterWorkout(s.plan, day, s.about.days) : s.plan, moved: false };
        }),
      notToday: () => set((s) => ({ plan: later(s.plan, today(), s.about.days), moved: true })),
      tapDay: (day) => {
        const { plan, about, log } = get();
        const next = tapDay(plan, about.days ?? [], day, today());
        if (next) set({ plan: flow(next.plan, today(), doneToday(log), next.days), about: { ...about, days: next.days }, moved: false });
        return !!next;
      },
      recall: (met) => set((s) => ({ friends: [...s.friends, ...met.filter((m) => !s.friends.some((f) => f.id === m.id))].sort((a, b) => b.at - a.at).slice(0, 200) })),
      meet: (friend) => set((s) => ({ friends: [friend, ...s.friends.filter((f) => f.id !== friend.id)].slice(0, 200) })),
      forget: () => set(fresh()),
    }),
    {
      name: 'even',
      version: 3,
      // version 3 opens in the look of the guide, once for everybody. What somebody picks after that stays
      migrate: (saved, version) => {
        const old = saved as Partial<State>;
        if (version < 3 && old.choices) old.choices = { ...old.choices, theme: START.theme };
        return old as State;
      },
      // a new setting that an older visit did not know gets its start value
      merge: (saved, now) => {
        const old = (saved ?? {}) as Partial<State>;
        const choices = { ...now.choices, ...known(old.choices ?? {}) };
        for (const key of Object.keys(CHOICES) as ChoiceKey[]) choices[key] = trial(key) ?? choices[key];
        // the answers count, not what an older version wrote down: a phone without them is asked, and keeps its days, friends and groups
        const setup = openPart(old.about ?? {}, old.handle || old.wish || '');
        return { ...now, ...old, choices, setup };
      },
    },
  ),
);

// ------------------------------------------------------------ small questions to the store
export const doneToday = (log: Done[]) => log.some((d) => d.day === today());
/** Minutes of the last seven days. */
export const weekMinutes = (log: Done[]) => log.filter((d) => daysBetween(d.day, today()) < 7).reduce((n, d) => n + d.minutes, 0);
/** Days since the last workout, or -1 when there was none yet. */
export const daysAway = (log: Done[]) => (log.length ? daysBetween(log[log.length - 1].day, today()) : -1);
