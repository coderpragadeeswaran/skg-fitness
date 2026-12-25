/* What happens in a workout, second by second. Everybody with the same length gets the same start and the same end,
   so two phones only need the same start time to stay together. No reps, no distance: only time.
   Exercise: 40 seconds move, 20 seconds breathe. Walk and ride: no breaks, easy and quicker parts take turns. */
import type { Activity } from '../../convex/meeting';
import type { Family } from './moves';
export type { Activity };

export const MOVE = 40; // seconds of moving
export const REST = 20; // seconds to breathe and get ready
export const FIRST_REST = 10; // before the first move, then 3, 2, 1, Go

export type Minutes = number; // whole minutes, from 3 to 30 (convex/meeting.ts)
export interface Part {
  family: Family;
  rest: number; // seconds before it
  long: number;
}

/** Exercise: every minute is one move. A stretch at the start and at the end, between them legs, push, step and core take turns,
    so the same muscles never work twice in a row. */
const TURNS: Family[] = ['legs', 'push', 'step', 'core'];
const exercise = (minutes: Minutes): Family[] => (minutes === 3 ? ['legs', 'push', 'reach'] : ['reach', ...Array.from({ length: minutes - 2 }, (_, i) => TURNS[i % 4]), 'reach']);

/** Seconds of the parts on the way: easy, quicker, easy, ... The three quick picks are made by hand, */
const BY_HAND: Record<'walk' | 'ride', Record<Minutes, number[]>> = {
  walk: { 10: [120, 60, 120, 60, 120, 60, 40], 6: [90, 60, 90, 60, 40], 3: [60, 45, 55] },
  ride: { 10: [80, 90, 80, 90, 80, 90, 70], 6: [60, 75, 70, 75, 60], 3: [50, 60, 50] },
};
/** all others come from this: rounds of about three minutes (a walk is quicker for a third of it, a ride for half), then a calm end. */
function onTheWay(minutes: Minutes, activity: 'walk' | 'ride'): number[] {
  if (BY_HAND[activity][minutes]) return BY_HAND[activity][minutes];
  const end = activity === 'walk' ? 40 : 60;
  const rounds = Math.round((minutes - 1) / 3);
  const time = lengthOf(minutes) - FIRST_REST - end;
  const quick = Math.floor((time / rounds) * (activity === 'walk' ? 1 / 3 : 1 / 2) / 5) * 5;
  const easy = Math.floor((time / rounds - quick) / 5) * 5;
  const over = time - rounds * (quick + easy); // a few seconds that do not divide: the first easy part is longer
  return [...Array.from({ length: rounds }, (_, i) => [easy + (i ? 0 : over), quick]).flat(), end];
}
const EASY = { walk: 'stroll', ride: 'roll' } as const;
const QUICK = { walk: 'pace', ride: 'pedal' } as const;

export function partsFor(minutes: Minutes, activity: Activity = 'home'): Part[] {
  if (activity === 'home') return exercise(minutes).map((family, i) => ({ family, rest: i ? REST : FIRST_REST, long: MOVE }));
  return onTheWay(minutes, activity).map((long, i) => ({ family: i % 2 ? QUICK[activity] : EASY[activity], rest: i ? 0 : FIRST_REST, long }));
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
