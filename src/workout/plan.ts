/* What happens in a workout, second by second. Everybody with the same length gets the same timeline,
   so two phones only need the same start time to stay together. No reps are counted: everyone moves for 40 seconds. */
import type { Family } from './moves';

export const MOVE = 40; // seconds of moving
export const REST = 20; // seconds to breathe and get ready
export const FIRST_REST = 10; // before the first move

export type Minutes = 10 | 6 | 3;

const ORDER: Record<Minutes, Family[]> = {
  10: ['reach', 'legs', 'push', 'step', 'core', 'legs', 'push', 'step', 'core', 'reach'],
  6: ['reach', 'legs', 'push', 'step', 'core', 'reach'],
  3: ['legs', 'push', 'reach'],
};
export const familiesFor = (minutes: Minutes): Family[] => ORDER[minutes];

export interface Moment {
  block: number; // which move, from 0
  resting: boolean; // true = breathe, the move of this block comes next
  left: number; // seconds until this part ends
  done: boolean;
}

/** Length of the whole workout in seconds. */
export const lengthOf = (minutes: Minutes) => ORDER[minutes].length * (MOVE + REST) - REST + FIRST_REST;

/** Where a workout is after `t` seconds. */
export function momentAt(minutes: Minutes, t: number): Moment {
  const blocks = ORDER[minutes].length;
  let at = Math.max(0, t);
  for (let block = 0; block < blocks; block++) {
    const rest = block ? REST : FIRST_REST;
    if (at < rest) return { block, resting: true, left: rest - at, done: false };
    at -= rest;
    if (at < MOVE) return { block, resting: false, left: MOVE - at, done: false };
    at -= MOVE;
  }
  return { block: blocks - 1, resting: false, left: 0, done: true };
}
