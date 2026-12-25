/* The three things you can do, in words. */
import type { Activity, Pick } from '../together';

interface Words {
  name: string; // on a button
  ing: string; // "You both said walking"
  with: string; // "Walk with Ben"
  sub: string;
  tip: string; // what to know before the start
  short: string; // the same in one line
}
export const ACTIVITY: Record<Activity, Words> = {
  home: { name: 'Exercise', ing: 'exercise', with: 'Exercise', sub: 'in your room, nothing needed', tip: '', short: '' },
  walk: { name: 'Walk', ing: 'walking', with: 'Walk', sub: 'outside, or around the house', tip: 'The voice leads you. A slow jog in between if you like. Keep the screen on, or it goes quiet.', short: 'The voice leads you. Keep the screen on.' },
  ride: { name: 'Ride', ing: 'cycling', with: 'Ride', sub: 'on your bike, the voice leads', tip: 'Listen, don’t look: eyes on the road. Keep the screen on, or the voice goes quiet.', short: 'Eyes on the road, the voice leads. Keep the screen on.' },
};
export const ORDER: Activity[] = ['home', 'walk', 'ride'];
export const ing = (pick: Pick | null) => (!pick || pick === 'any' ? 'anything' : ACTIVITY[pick].ing);

/** "Ben", "Ben and Asha", "Ben, Asha and 3 more" */
export function names(list: string[], most = 2): string {
  if (list.length <= 1) return list[0] ?? 'Somebody';
  if (list.length <= most) return `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
  return `${list.slice(0, most).join(', ')} and ${list.length - most} more`;
}
export const clock = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
