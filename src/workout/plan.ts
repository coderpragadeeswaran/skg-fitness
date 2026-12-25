/* What happens in a workout, second by second. Everybody with the same length gets the same start and the same end,
   so two phones only need the same start time to stay together. No reps, no distance: only time.
   Exercise: 40 seconds move, 20 seconds breathe. Walk and ride: no breaks, easy and quicker parts take turns. */
import type { Activity } from '../../convex/meeting';
import type { Family } from './moves';
export type { Activity };

export const MOVE = 40; // seconds of moving
export const REST = 20; // seconds to breathe and get ready
export const FIRST_REST = 10; // before the first move, then 3, 2, 1, Go

export type Minutes = 10 | 6 | 3;
export interface Part {
  family: Family;
  rest: number; // seconds before it
  long: number;
}

const EXERCISE: Record<Minutes, Family[]> = {
  10: ['reach', 'legs', 'push', 'step', 'core', 'legs', 'push', 'step', 'core', 'reach'],
  6: ['reach', 'legs', 'push', 'step', 'core', 'reach'],
  3: ['legs', 'push', 'reach'],
};
/** Seconds of the parts on the way: easy, quicker, easy, ... */
const ON_THE_WAY: Record<'walk' | 'ride', Record<Minutes, number[]>> = {
  walk: { 10: [120, 60, 120, 60, 120, 60, 40], 6: [90, 60, 90, 60, 40], 3: [60, 45, 55] },
  ride: { 10: [80, 90, 80, 90, 80, 90, 70], 6: [60, 75, 70, 75, 60], 3: [50, 60, 50] },
};
const EASY = { walk: 'stroll', ride: 'roll' } as const;
const QUICK = { walk: 'pace', ride: 'pedal' } as const;

export function partsFor(minutes: Minutes, activity: Activity = 'home'): Part[] {
  if (activity === 'home') return EXERCISE[minutes].map((family, i) => ({ family, rest: i ? REST : FIRST_REST, long: MOVE }));
  return ON_THE_WAY[activity][minutes].map((long, i) => ({ family: i % 2 ? QUICK[activity] : EASY[activity], rest: i ? 0 : FIRST_REST, long }));
}

export interface Moment {
  block: number; // which part, from 0
  resting: boolean; // true = breathe, the move of this block comes next
  left: number; // seconds until this part ends
  done: boolean;
}

/** Length of the whole workout in seconds, the same for every activity (a test checks it). */
export const lengthOf = (minutes: Minutes, activity: Activity = 'home') => partsFor(minutes, activity).reduce((n, p) => n + p.rest + p.long, 0);

/** Where a workout is after `t` seconds. */
export function momentAt(minutes: Minutes, t: number, activity: Activity = 'home'): Moment {
  const parts = partsFor(minutes, activity);
  let at = Math.max(0, t);
  for (const [block, { rest, long }] of parts.entries()) {
    if (at < rest) return { block, resting: true, left: rest - at, done: false };
    at -= rest;
    if (at < long) return { block, resting: false, left: long - at, done: false };
    at -= long;
  }
  return { block: parts.length - 1, resting: false, left: 0, done: true };
}
