/* Where a room stands, seen from this phone. One answer, so the page only has to show it. */
import { lengthOf } from '../workout/plan';
import type { Person, RoomView } from './types';

export type Step =
  | 'alone' // nobody came yet
  | 'quiet' // they were here and are away now
  | 'pick' // you did not pick yet
  | 'wait' // you picked, somebody else did not
  | 'differ' // different picks
  | 'agreed' // one thing for all: say yes
  | 'own' // everybody does their own: say yes
  | 'running'; // the workout is on

export const meIn = (room: RoomView): Person | undefined => room.people.find((p) => p.me);
export const othersIn = (room: RoomView) => room.people.filter((p) => !p.me && p.here);

export function stepOf(room: RoomView, now: number): Step {
  if (room.startsAt !== null && now < room.startsAt + lengthOf(room.minutes) * 1000) return 'running';
  const others = othersIn(room);
  if (!others.length) return room.gone.length || room.people.some((p) => !p.me) ? 'quiet' : 'alone';
  if (room.lead) return room.activity ? 'agreed' : 'pick';
  if (!meIn(room)?.picked) return 'pick';
  if (others.some((p) => !p.picked)) return 'wait';
  return room.own ? 'own' : room.activity ? 'agreed' : 'differ';
}
