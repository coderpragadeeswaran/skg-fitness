/* The four practice friends. They are not real people, they follow fixed steps, and the app says so everywhere.
   With them you can try the whole flow with nobody around: src/together/practice.ts plays them. */
import type { Way } from '../together/practice';

export interface PracticeFriend {
  id: string; // also the name of the printed portrait, public/people/<id>.webp
  name: string;
  way: Way; // what they do when you two pick
  line: string; // the same, in words
  photo: { id: string; x: number; y: number; zoom: number }; // x, y = the point of the photo (0 to 1) that stays in the middle
}
export const PRACTICE: PracticeFriend[] = [
  { id: 'arun', name: 'Arun', way: 'same', line: 'picks the same as you', photo: { id: 'ride02', x: 0.52, y: 0.42, zoom: 1.25 } },
  { id: 'meera', name: 'Meera', way: 'change', line: 'wants something else first', photo: { id: 'liked57', x: 0.42, y: 0.42, zoom: 1.2 } },
  { id: 'tomas', name: 'Tomas', way: 'swap', line: 'changes when you change', photo: { id: 'home01', x: 0.55, y: 0.55, zoom: 1.15 } },
  { id: 'amara', name: 'Amara', way: 'late', line: 'comes a little late', photo: { id: 'liked56', x: 0.55, y: 0.55, zoom: 1.05 } },
];
export const NOT_REAL = 'practice friend, not a real person';

/** Somebody on the People page: a practice friend, or a real one. Real friends have no photo here, only their name. */
export interface Face {
  id: string;
  name: string;
  practice?: PracticeFriend;
  line: string; // what stands under the name
  call: string; // what a tap does, "Try it with Arun"
  at?: number; // a friend: when you last moved together
  onGo: () => void;
}
