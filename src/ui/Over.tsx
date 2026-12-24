/* What can lie over a page for a moment: the loading picture and the words of a great. */
import { create } from 'zustand';
import greats from '../app/greats.json'; // real words, each with its source
import { pick } from '../app/choices';
import { daysAway, today, useStore } from '../app/store';
import { Piece } from './Piece';

export interface Great {
  id: string;
  who: string;
  line: string;
  when: string;
  where: string;
  moment: string;
}
type Layer = { kind: 'load' | 'greats'; id: string; great?: Great; n: number } | null;
const useOver = create<{ layer: Layer; next: Layer }>(() => ({ layer: null, next: null }));
let count = 0;
const show = (kind: 'load' | 'greats', id: string, great?: Great) => useOver.setState({ layer: { kind, id, great, n: ++count } });

export const showLoad = (id?: string) => id !== 'off' && show('load', id && id !== 'each' ? id : pick('load', 'each'));

/** After days away a line about coming back, after a day that slipped one for a bad day, else one for the morning. The next one on every day. */
function greatOfTheDay(): Great {
  const { log, visits, moved } = useStore.getState();
  const moment = daysAway(log) > 3 ? 'missed_days' : moved ? 'bad_day' : 'morning';
  const list = (greats as Great[]).filter((g) => g.moment === moment);
  return { ...list[(visits + log.length) % list.length], moment: moment.replace('_', ' ') };
}
export function showGreat(id?: string) {
  const choice = id ?? useStore.getState().choices.greats;
  if (choice === 'off') return;
  useStore.getState().set({ greatDay: today() });
  let picture = pick('greats', choice);
  // "Two bad days" speaks about the last days, so it only comes by itself after some time away
  if (choice === 'each' && picture === 'reply' && daysAway(useStore.getState().log) < 3) picture = pick('greats', 'each');
  show('greats', picture, greatOfTheDay());
}

export function Over() {
  const layer = useOver((s) => s.layer);
  if (!layer) return null;
  const close = () => useOver.setState((s) => (s.layer?.n === layer.n ? { layer: null } : {}));
  return (
    <div id="over">
      <Piece key={layer.n} kind={layer.kind} id={layer.id} extra={{ great: layer.great, close }} />
    </div>
  );
}
