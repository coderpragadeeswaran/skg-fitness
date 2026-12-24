/* Who is beside you in the next workout: a friend in a shared room, somebody who did it earlier, or nobody. */
import { create } from 'zustand';
import type { Beside } from '../workout/session';
import { SAMPLES } from './people';

export interface Companion {
  beside: Beside | null;
  room: string; // the shared room, '' when you are not in one
  startsAt?: number; // the shared start
}
const arun = SAMPLES[0];
export const besideSample = (s = arun): Beside => ({ name: s.name, note: `${s.earlier} today, sample` });

export const useCompanion = create<Companion>(() => ({ beside: besideSample(), room: '' }));
export const alone = () => useCompanion.setState({ beside: null, room: '', startsAt: undefined });
export const withSample = (id = arun.id) => useCompanion.setState({ beside: besideSample(SAMPLES.find((s) => s.id === id)), room: '', startsAt: undefined });
export const withPerson = (name: string, note: string, room = '', startsAt?: number) => useCompanion.setState({ beside: { name, note }, room, startsAt });
