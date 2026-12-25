/* Which page is open. The address after # is the page, so the back button and shared links work: #/room/K7PQM */
import { create } from 'zustand';
import { trial } from './trial';

export type PageName = 'landing' | 'today' | 'people' | 'wall' | 'you' | 'settings' | 'workout' | 'done' | 'onemove' | 'room' | 'ready' | 'group' | 'streak';
/** From left to right. It decides if a page change goes forward or back. */
const ORDER: PageName[] = ['landing', 'today', 'people', 'wall', 'you', 'settings', 'group', 'room', 'ready', 'onemove', 'workout', 'done', 'streak'];
/** These pages fill the screen, without the bottom bar. */
export const ALONE: PageName[] = ['landing', 'workout', 'done', 'onemove', 'room', 'ready', 'group', 'streak'];

export interface Place {
  page: PageName;
  arg: string;
  n: number; // counts up, so opening the same page twice is a new page
  dir: 'fwd' | 'back';
  from: HTMLElement | null; // the button that was pressed
}

const parse = (hash: string): Pick<Place, 'page' | 'arg'> => {
  const [, page = '', arg = ''] = hash.replace(/^#/, '').split('/');
  return ORDER.includes(page as PageName) ? { page: page as PageName, arg } : { page: 'landing', arg: '' };
};

export const useNav = create<Place>(() => {
  const first = parse(location.hash);
  // a workout or a finish card cannot be opened from outside, there is nothing running
  return { ...((first.page === 'workout' && !trial('move')) || first.page === 'done' ? { page: 'today' as const, arg: '' } : first), n: 0, dir: 'fwd', from: null };
});

export function go(page: PageName, arg = '', from: HTMLElement | null = null) {
  const now = useNav.getState();
  if (now.page === page && now.arg === arg) return;
  const dir = ORDER.indexOf(page) >= ORDER.indexOf(now.page) ? 'fwd' : 'back';
  const hash = '#/' + page + (arg ? '/' + arg : '');
  // the phone's back button leads out of a workout, not back into it
  if (now.page === 'workout' || now.page === 'done' || now.page === 'landing') history.replaceState(null, '', hash);
  else history.pushState(null, '', hash);
  useNav.setState({ page, arg, n: now.n + 1, dir, from });
}

window.addEventListener('popstate', () => {
  const now = useNav.getState();
  const to = parse(location.hash);
  if (to.page === 'workout' || to.page === 'done') to.page = 'today';
  if (to.page !== now.page || to.arg !== now.arg) useNav.setState({ ...to, n: now.n + 1, dir: 'back', from: null });
});
window.addEventListener('hashchange', () => {
  const now = useNav.getState();
  const to = parse(location.hash);
  if (to.page !== now.page || to.arg !== now.arg) useNav.setState({ ...to, n: now.n + 1, dir: 'fwd', from: null });
});
