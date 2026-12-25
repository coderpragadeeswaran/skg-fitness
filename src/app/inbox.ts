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

export const useInbox = create<Inbox & { shut: string[] }>(() => ({ asks: [], friends: [], groups: [], shut: shutBefore() }));
/** A small sheet that asks or tells one thing. */
export const useSheet = create<{
  adult: null | { then: () => void; list: boolean }; // 18 or over? list = and may others see you in who is here now
  note: string;
  who: string; // the public id of a friend, '' = closed
  share: boolean; // who may watch you live
  sure: null | { text: string; yes: string; onYes: () => void }; // "Are you sure?"
}>(() => ({ adult: null, note: '', who: '', share: false, sure: null }));

/** "I have the app open", with what others may know: the name, and if it may stand in the list of who is here now. */
export const sayHello = () => {
  const { name, adult, listed } = useStore.getState();
  return together.hello(name || 'Someone', adult, listed);
};
let forgetting = false;
/** Deletes everything on the server, then everything on this phone, and starts the app as new. Throws when there is no connection: then nothing here was touched. */
export async function forgetAll() {
  forgetting = true; // no "I am here" in between, it would write a new row
  try {
    await together.forget();
  } finally {
    forgetting = false;
  }
  localStorage.removeItem(KEPT);
  useStore.getState().forget();
  location.hash = '';
  location.reload();
}

/** Called once at the start. */
export function openInbox() {
  const hello = () => {
    if (document.visibilityState !== 'visible' || forgetting) return;
    const { wish, name, set } = useStore.getState();
    void sayHello().catch(() => {});
    // a username that was picked without internet. When somebody has it by now, the app asks once more on the next visit
    if (wish) void together.claim(wish, name || 'Someone').then((mine) => set(mine ? { handle: wish, wish: '' } : { wish: '', setup: 'name' }), () => {});
  };
  hello();
  setInterval(hello, SIGN);
  document.addEventListener('visibilitychange', hello);
  // whoever you started with stands in your people, also when one of you stopped before the end
  void together.met().then((met) => met.length && useStore.getState().recall(met), () => {});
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
  else useSheet.setState({ adult: { then, list: false } });
}
/** Before the list of who is here now: whoever sees it stands in it too, so this has a yes of its own. */
export function asListed(then: () => void) {
  if (useStore.getState().listed) then();
  else useSheet.setState({ adult: { then, list: true } });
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

/** Asks somebody to be friends, or says yes when they asked. For people you never moved with: 18 or over first. */
export function befriend(phone: string) {
  const { friends, name } = useStore.getState();
  const ask = () => void together.friend.add(phone, name || 'Someone').catch(() => useSheet.setState({ note: 'No connection. Try again in a moment.' }));
  if (friends.some((f) => f.id === phone)) ask();
  else asAdult(ask);
}

/** What the voice says when a friend cheers: "Meera says: keep going, Praga!" The server only gets the number, so nobody can write something else. */
export const CHEERS = ['keep going', 'you’ve got this', 'nice and easy', 'looking good'];
/** Sends the next line. The server takes one every 15 seconds. */
let line = Math.floor(Math.random() * CHEERS.length);
export const cheer = (phone: string) => void together.sharing.cheer(phone, line++ % CHEERS.length).catch(() => {});

/** Somebody you never moved with and who is not your friend. */
export const isNew = (ask: Ask) => ask.stranger && !useStore.getState().friends.some((f) => f.id === ask.phone);

/** Somebody asked you, and you say yes. */
export function sayYes(ask: Ask) {
  const yes = () => {
    void together.answer(ask.id, 'yes');
    go('room', ask.code);
  };
  if (isNew(ask)) asAdult(yes);
  else yes();
}
