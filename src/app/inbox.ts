/* What others want from you, live: requests, answers, groups. And asking somebody yourself.
   There are no push messages: everything is seen when the app is open, or the next time somebody opens it. The app says so. */
import { create } from 'zustand';
import { together, type Ask, type Inbox } from '../together';
import { go } from './nav';
import { useStore } from './store';

const SIGN = 20_000; // ms between two "I have the app open"
const KEPT = 'even-shut';
const shutBefore = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(KEPT) ?? '[]') as string[];
  } catch {
    return [];
  }
};

export const useInbox = create<Inbox & { shut: string[] }>(() => ({ asks: [], groups: [], shut: shutBefore() }));
/** A small sheet that asks or tells one thing. */
export const useSheet = create<{ adult: null | (() => void); note: string }>(() => ({ adult: null, note: '' }));

/** Called once at the start. */
export function openInbox() {
  const hello = () => document.visibilityState === 'visible' && void together.hello(useStore.getState().name || 'Someone').catch(() => {});
  hello();
  setInterval(hello, SIGN);
  document.addEventListener('visibilitychange', hello);
  together.inbox((inbox) => inbox && useInbox.setState(inbox));
}

/** A notice was seen. keep = also after the app was closed. */
export function shut(id: string, keep = true) {
  const list = [...useInbox.getState().shut, id].slice(-60);
  useInbox.setState({ shut: list });
  try {
    if (keep) localStorage.setItem(KEPT, JSON.stringify([...shutBefore(), id].slice(-60)));
  } catch {
    /* private window */
  }
}

/** Before the first meeting with somebody you do not know: one tap, 18 or over. */
export function asAdult(then: () => void) {
  if (useStore.getState().adult) then();
  else useSheet.setState({ adult: then });
}

/** "Move with me": sends a request and opens the room where you wait for the answer. */
export async function moveWith(to: { post?: string; phone?: string }, who: string) {
  const { minutes, name } = useStore.getState();
  try {
    const { code, why } = await together.ask(to, minutes, name || 'Someone');
    if (code) go('room', code);
    else useSheet.setState({ note: why === 'no' ? `${who} said not now today. Try another day.` : 'That were enough requests for today.' });
  } catch {
    useSheet.setState({ note: `${who} can’t be asked right now. Maybe the internet is gone, or they have not opened the app for long.` });
  }
}

/** Somebody asked you, and you say yes. */
export function sayYes(ask: Ask) {
  const yes = () => {
    void together.answer(ask.id, 'yes');
    go('room', ask.code);
  };
  if (ask.stranger) asAdult(yes);
  else yes();
}
