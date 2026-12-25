/* The questions of the first visit. Five that everybody answers (the username and the four in `must`), then up to five that can be skipped.
   The level decides which question comes and how it is asked. Rule: no question without a use. `apply` says what each answer changes in the app,
   and a test checks that every single answer changes something. Nothing about weight, body, illness or age is asked. */
import type { Family, Room } from '../workout/moves';
import type { Activity, Minutes } from '../workout/plan';
import type { Choices } from './choices';

export type Level = 'new' | 'mid' | 'pro';
export interface About {
  level?: Level;
  most?: 'walk' | 'run' | 'ride' | 'home';
  time?: '3' | '6' | '10';
  start?: string; // the question that is another one for each level
  startLater?: boolean; // the level was changed later, then this question may be skipped too
  beside?: 'friend' | 'new' | 'me';
  days?: number[]; // days of the week that fit, 0 = Sunday
  clothes?: 'any' | 'sport';
  quiet?: 'quiet' | 'loud';
  words?: 'yes' | 'no'; // a good line in the morning
}
export interface Option {
  id: string;
  text: string;
  small?: string;
}
export interface Question {
  id: keyof About;
  ask: string; // the big words, \n = a new line
  line?: string;
  options: Option[];
}

const by = <T>(a: About, start: T, mid: T, pro: T): T => (a.level === 'pro' ? pro : a.level === 'mid' ? mid : start);
const WHAT: Option[] = [
  { id: 'walk', text: 'Walk', small: 'outside, or around the house' },
  { id: 'run', text: 'Run', small: 'slow jogs, some walking' },
  { id: 'ride', text: 'Ride', small: 'on your bike' },
  { id: 'home', text: 'Exercise', small: 'in your room, nothing needed' },
];
const LEVELS: Option[] = [
  { id: 'new', text: 'Beginner', small: 'just starting, or starting again' },
  { id: 'mid', text: 'In between', small: 'now and then' },
  { id: 'pro', text: 'Expert', small: 'most days of the week' },
];

/** What is still open on this phone. Everybody answers the five of `must` once, also a phone that knew the app before there were questions.
    'new' = the five are open, 'name' = only the username is, 'done' = nothing. */
export const openPart = (a: About, username: string): 'new' | 'name' | 'done' => (must(a).some((q) => a[q.id] === undefined && !(q.id === 'start' && a.startLater)) ? 'new' : username ? 'done' : 'name');

/** Everybody answers these. */
export function must(a: About): Question[] {
  return [
    { id: 'level', ask: 'How used to\nthis are you?', options: LEVELS },
    { id: 'most', ask: by(a, 'What sounds\ngood?', 'What do you\ndo most?', 'What’s your\nthing?'), options: WHAT },
    {
      id: 'time',
      ask: by(a, 'How long\nfeels easy?', 'How long do\nyou have?', 'How long\nusually?'),
      options: [
        { id: '3', text: '3 min', small: by(a, 'that counts', 'between two things', 'a quick one') },
        { id: '6', text: '6 min', small: by(a, 'a good start', 'most people have that', 'a short one') },
        { id: '10', text: '10 min', small: by(a, 'when you have time', 'the whole thing', 'the whole thing') },
      ],
    },
    by<Question>(
      a,
      {
        id: 'start',
        ask: 'Floor, or only\nstanding?',
        line: 'For the days at home.',
        options: [
          { id: 'stand', text: 'Only standing', small: 'nothing on the floor' },
          { id: 'floor', text: 'Floor is fine' },
        ],
      },
      {
        id: 'start',
        ask: 'Push-ups,\nbut where?',
        line: 'For the days at home.',
        options: [
          { id: 'wall', text: 'On the wall' },
          { id: 'knees', text: 'On my knees' },
          { id: 'toes', text: 'On my toes' },
        ],
      },
      {
        id: 'start',
        ask: 'What should\nbe hard?',
        line: 'For the days at home. The rest gets one step easier.',
        options: [
          { id: 'legs', text: 'Legs' },
          { id: 'push', text: 'Push-ups' },
          { id: 'core', text: 'The middle' },
          { id: 'all', text: 'All of it' },
        ],
      },
    ),
  ];
}

/** Each of these has a Skip. */
export function more(a: About): Question[] {
  const beside: Question = {
    id: 'beside',
    ask: by(a, 'Alone, or\ntogether?', 'Who with?', 'Who keeps\nup?'),
    options: [
      { id: 'friend', text: 'A friend', small: 'you invite them' },
      { id: 'new', text: 'Somebody new', small: 'who is here now, 18 and over' },
      { id: 'me', text: 'Just me', small: 'and a beat' },
    ],
  };
  const days: Question = { id: 'days', ask: by(a, 'Which days\nare easy?', 'Which days\nfit you?', 'Which days\nare yours?'), line: 'Three a week are the plan. A day that does not happen just moves.', options: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((text, i) => ({ id: String((i + 1) % 7), text })) };
  const clothes: Question = {
    id: 'clothes',
    ask: by(a, 'What do you\nwear for it?', 'Changing\nfor it?', 'Changing\nfirst?'),
    options: [
      { id: 'any', text: 'What I have on', small: 'then no floor and no wide steps' },
      { id: 'sport', text: 'Sports clothes', small: 'every move is fine' },
    ],
  };
  const quiet: Question = {
    id: 'quiet',
    ask: by(a, 'Somebody asleep\nnext door?', 'Loud feet,\nor quiet?', 'Thin walls?'),
    options: [
      { id: 'quiet', text: 'Keep it quiet', small: 'no running on the spot' },
      { id: 'loud', text: 'Loud is fine' },
    ],
  };
  const words: Question = {
    id: 'words',
    ask: by(a, 'A good line in\nthe morning?', 'Words of the\ngreats?', 'Words, or\njust go?'),
    options: [
      { id: 'yes', text: 'One a day', small: 'real words of real people' },
      { id: 'no', text: 'No, just go' },
    ],
  };
  return by(a, [beside, clothes, quiet, days, words], [days, beside, quiet, clothes, words], [days, words, beside, quiet, clothes]);
}

/** After another level: its own question, and everything that was skipped before, now in the words of that level. */
export const afterLevel = (a: About): (keyof About)[] => ['start', ...more(a).map((q) => q.id).filter((id) => a[id] === undefined)];
/** How an answer reads on the page You. */
export function answerOf(q: Question, a: About): string {
  const value = a[q.id];
  if (value === undefined) return 'Skipped';
  if (!Array.isArray(value)) return q.options.find((o) => o.id === value)?.text ?? 'Skipped';
  if (!value.length) return 'Any day';
  return value.length === q.options.length ? 'Every day' : q.options.filter((o) => value.includes(Number(o.id))).map((o) => o.text).join(', ');
}

type Levels = Partial<Record<Family, number>>;
/** The version of each move somebody begins with (0 = the softest). Easier and Harder change it any time. */
const FIRST: Record<Level, Levels> = {
  new: { legs: 0, push: 0, step: 0, core: 0, roll: 0, pedal: 0 },
  mid: { legs: 0, push: 1, step: 1, core: 1, roll: 1, pedal: 0 },
  pro: { legs: 1, push: 2, step: 1, core: 2, roll: 1, pedal: 1 },
};
const PUSH: Record<string, number> = { wall: 0, knees: 1, toes: 2 };

export interface Settings {
  minutes?: Minutes;
  activity?: Activity;
  levels?: Levels;
  room?: Partial<Room>;
  choices?: Partial<Choices>;
  days?: number[];
}
/** What one answer changes. The other things stay as they are. (`beside` changes who is offered first: Today, People and companion.ts read it.) */
export function apply(id: keyof About, a: About): Settings {
  switch (id) {
    case 'level':
      return { levels: FIRST[a.level!], room: { standing: false } };
    case 'most':
      return { activity: a.most === 'run' ? 'walk' : a.most, levels: { pace: a.most === 'run' ? 1 : 0 } };
    case 'time':
      return { minutes: Number(a.time) as Minutes };
    case 'start': {
      if (a.level === 'new') return { room: { standing: a.start === 'stand' } };
      if (a.level === 'mid') return { levels: { push: PUSH[a.start!] } };
      const hard = (f: string) => (a.start === 'all' || a.start === f ? 1 : 0);
      return { levels: { legs: hard('legs'), push: 1 + hard('push'), core: 1 + hard('core') } };
    }
    case 'days':
      return { days: a.days };
    case 'clothes':
      return { room: { clothes: a.clothes === 'any' } };
    case 'quiet':
      return { room: { quiet: a.quiet === 'quiet' } };
    case 'words':
      return { choices: { greats: a.words === 'no' ? 'off' : 'each' } };
    case 'beside':
    case 'startLater':
      return {};
  }
}

/** One line on Today: what the answers did. Only as long as it is still true: somebody who picks something else does not need it. */
export function summary(a: About, now: { activity: Activity; minutes: Minutes }): string {
  if (!a.level || !a.most || !a.time) return '';
  if (apply('most', a).activity !== now.activity || apply('time', a).minutes !== now.minutes) return '';
  const what = { walk: 'a walk', run: 'walk and jog', ride: 'a ride', home: 'exercise' }[a.most];
  const how = { new: 'an easy start', mid: 'middle moves', pro: 'strong moves' }[a.level];
  return `Set for you: ${what}, ${a.time} min, ${how}.`;
}
/** The number after the name. The ones that mean something else to some people are left out. */
const NUMBERS = [2, 5, 7, 9, 11, 12, 17, 21, 23, 24, 27, 32, 36, 41, 45, 47, 52, 56, 63, 64, 71, 74, 81, 92, 99];
export const someNumbers = () => [...NUMBERS].sort(() => Math.random() - 0.5);
