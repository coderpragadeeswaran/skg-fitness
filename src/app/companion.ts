/* Who is beside you in the next workout: a friend in a shared room, somebody who did it earlier, or nobody. */
import { create } from 'zustand';
import type { Beside } from '../workout/session';
import { go, useNav, type PageName } from './nav';

export interface Companion {
  beside: Beside | null;
  room: string; // the shared room, '' when you are not in one
  startsAt?: number; // the shared start
  mates: { id: string; name: string }[]; // everybody who is with you in the room right now
}
const NOBODY = { room: '', startsAt: undefined, mates: [] };

export const useCompanion = create<Companion>(() => ({ beside: null, room: '', mates: [] }));
/** `room` = others in that room can go beside this workout later. */
export const alone = (room = '') => useCompanion.setState({ ...NOBODY, beside: null, room });
let before: PageName = 'today';
/** Every start alone goes over one page that says what comes and asks "Ready?" (pages/Start.tsx). `room` as above. */
export const startAlone = (from: HTMLElement | null = null, room = '') => {
  alone(room);
  const { page } = useNav.getState();
  before = page === 'done' || page === 'room' ? 'today' : page;
  go('start', '', from);
};
export const backFromStart = () => go(before);
/** Somebody who did it earlier. */
export const withEarlier = (name: string, note: string) => useCompanion.setState({ ...NOBODY, beside: { name, note } });
