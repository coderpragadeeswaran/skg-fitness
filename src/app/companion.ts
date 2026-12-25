/* Who is beside you in the next workout: a friend in a shared room, somebody who did it earlier, or nobody. */
import { create } from 'zustand';
import type { Beside } from '../workout/session';
import { SAMPLES } from './people';
import { useStore } from './store';

export interface Companion {
  beside: Beside | null;
  room: string; // the shared room, '' when you are not in one
  startsAt?: number; // the shared start
  mates: { id: string; name: string }[]; // everybody who is with you in the room right now
}
const arun = SAMPLES[0];
const NOBODY = { room: '', startsAt: undefined, mates: [] };
export const besideSample = (s = arun): Beside => ({ name: s.name, note: `${s.earlier} today, sample` });

export const useCompanion = create<Companion>(() => ({ beside: useStore.getState().about.beside === 'me' ? null : besideSample(), room: '', mates: [] }));
/** `room` = others in that room can go beside this workout later. */
export const alone = (room = '') => useCompanion.setState({ ...NOBODY, beside: null, room });
export const withSample = (id = arun.id) => useCompanion.setState({ ...NOBODY, beside: besideSample(SAMPLES.find((s) => s.id === id)) });
/** Somebody who did it earlier. */
export const withEarlier = (name: string, note: string) => useCompanion.setState({ ...NOBODY, beside: { name, note } });
