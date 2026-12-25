/* Everything a person can switch in Settings, and the value the app starts with.
   To change how the app looks on the first open, change only START. */

import { trial } from './trial';

export interface Option {
  id: string;
  name: string;
}
const EACH: Option = { id: 'each', name: 'Another one each time' };

export const CHOICES = {
  theme: [
    { id: 'cinema', name: 'Last row' },
    { id: 'lamp', name: 'Red lamp' },
    { id: 'backpage', name: 'Back page' },
    { id: 'lane', name: 'Bike lane' },
    { id: 'sheet', name: 'Seven am' },
    { id: 'court', name: 'Painted court' },
    { id: 'stencil', name: 'Spray mark' },
    { id: 'truck', name: 'Painted truck' },
    { id: 'night', name: 'Night ride' },
    { id: 'lime', name: 'Black and lime' },
    { id: 'skg', name: 'Black and lime V' },
  ],
  screen: [
    { id: 'phone', name: 'Phone view' },
    { id: 'wide', name: 'Full laptop view' },
  ],
  cursor: [
    { id: 'bob', name: 'Elastic bob' },
    { id: 'comet', name: 'Comet trail' },
    { id: 'sparkles', name: 'Sparkles' },
    { id: 'fog', name: 'Fog you can wipe' },
    { id: 'plain', name: 'Just the arrow' },
  ],
  click: [
    { id: 'slug', name: 'Pushed out' },
    { id: 'buckle', name: 'Clicks shut' },
    { id: 'key', name: 'Stays down' },
    { id: 'door', name: 'The door opens' },
  ],
  change: [
    { id: 'places', name: 'Taking places' },
    { id: 'walk', name: 'Walk past them' },
    { id: 'zero', name: 'Through the 0' },
  ],
  greats: [
    EACH,
    { id: 'spoken', name: 'At talking speed' },
    { id: 'water', name: 'Written in water' },
    { id: 'subtitle', name: 'Subtitle' },
    { id: 'between', name: 'Between two lines' },
    { id: 'daybreak', name: 'Light on the wall' },
    { id: 'reply', name: 'Two bad days' },
    { id: 'underdoor', name: 'Under the door' },
    { id: 'overnight', name: 'Half tonight' },
    { id: 'off', name: 'No quotes' },
  ],
  move: [
    { id: 'numeral', name: 'Behind you both' },
    { id: 'shadow', name: 'Two shadows' },
    { id: 'tworooms', name: 'Two rooms' },
  ],
  load: [
    { id: 'fog', name: 'Wipe it' },
    { id: 'laces', name: 'Laces' },
    { id: 'clock', name: 'Now' },
  ],
  person: [
    { id: 'dots', name: 'Printed in dots' },
    { id: 'side', name: 'Side by side' },
    { id: 'sky', name: 'Their sky now' },
  ],
  wall: [
    { id: 'knock', name: 'Knock twice' },
    { id: 'onesky', name: 'One long sky' },
    { id: 'trail', name: 'Stand next to them' },
  ],
} satisfies Record<string, Option[]>;

export type ChoiceKey = keyof typeof CHOICES;
export type Choices = Record<ChoiceKey, string>;

export const START: Choices = {
  theme: 'skg', // the look of a first visit. 'lime' is our own black and lime
  screen: 'phone',
  cursor: 'bob',
  click: 'slug',
  change: 'places',
  greats: 'each',
  move: 'numeral',
  load: 'fog',
  person: 'dots',
  wall: 'knock',
};

/** What a phone saved, without the things that are not in the lists any more. Those get the value of the start. */
export const known = (saved: Partial<Choices>): Partial<Choices> => Object.fromEntries(Object.entries(saved).filter(([key, value]) => CHOICES[key as ChoiceKey]?.some((o) => o.id === value)));

/** One of these on each visit. */
// 'reel' is the one with all the photos, so it comes between the others
export const LANDINGS = ['ridge', 'reel', 'gap', 'reel', 'open', 'reel', 'lane', 'reel', 'forest', 'reel', 'cracks', 'reel'];
export const FINISHES = ['behind', 'floor', 'horizon', 'twoplaces', 'contact'];

/** 'each' gives the next one of the list on every call and remembers where it was. */
export function turnOf(name: string, list: string[]): string {
  const asked = trial(name);
  if (asked && list.includes(asked)) return asked;
  let n = 0;
  try {
    n = Number(localStorage.getItem('even-turn-' + name) ?? Math.floor(Math.random() * list.length));
    localStorage.setItem('even-turn-' + name, String(n + 1));
  } catch {
    n = Math.floor(Math.random() * list.length);
  }
  return list[n % list.length];
}
export function pick(key: ChoiceKey, value: string): string {
  if (value !== 'each') return value;
  return turnOf(key, CHOICES[key].map((o) => o.id).filter((id) => id !== 'each' && id !== 'off'));
}
