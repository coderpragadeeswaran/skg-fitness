/* The rules of the meeting before a workout. Only thinking, no database: the server (rooms.ts) uses them, and the tests.
   Everybody picks something. The same pick: "Jinx!". Different picks: change, or stay and wait.
   Then everybody is asked "Can we start?". All said yes: it starts. Only some: when half of them said yes, the others have
   five seconds, then it starts with those who said yes. So nobody can hold up the rest by playing around.
   In a group the admin picks and asks (`lead`), so eight people do not have to agree. */
export type Activity = 'home' | 'walk' | 'ride';
export type Pick = Activity | 'any'; // any = "you choose"
export const ACTIVITIES: Activity[] = ['home', 'walk', 'ride'];

export interface Member {
  key: string;
  pick: Pick | null;
  was: Pick | null; // the pick before
  changedIn: number; // the round in which they changed it
  stays: boolean; // "I stay with mine"
  ready: boolean;
}
export interface News {
  kind: 'jinx' | 'changed' | 'swapped' | 'any' | 'own' | 'lead';
  who: string; // key of the person who made it happen
}
export interface Meeting {
  round: number; // goes up with every pick. A press that belongs to an older round does not count
  activity: Activity | null; // what everybody agreed on
  own: boolean; // everybody does their own, same start and same end
  news: News | null;
  lead: string | null; // key of the admin, only in groups
  asked: boolean; // groups: the admin asked "Can we start?"
  countTo: number | null; // end of the five seconds
}
export const LEAST = 3; // minutes of the shortest workout
export const MOST = 30; // and of the longest
export const rightLength = (minutes: number) => Number.isInteger(minutes) && minutes >= LEAST && minutes <= MOST;
export const GRACE = 5000; // ms for those who did not say yes yet
export const STOP = 10_000; // ms of "breathe with me"
type Dice = () => number;
const oneOf = (list: Activity[], dice: Dice) => list[Math.floor(dice() * list.length)];

/** Somebody picks or changes. `seen` = the round that was on their screen when they pressed. */
export function choose(m: Meeting, all: Member[], me: Member, pick: Pick, seen: number, dice: Dice = Math.random) {
  if (m.lead && m.lead !== me.key) return;
  if (pick === me.pick) return;
  const other = all.length === 2 && !m.lead ? all.find((p) => p !== me) : undefined;
  // both changed to the pick of the other one before they could see it
  const swapped = other && me.pick && other.was === pick && other.changedIn === m.round && seen < m.round;
  again(m, all);
  if (swapped) {
    // they are fine with both, so the app takes one of the two
    m.activity = oneOf([me.pick, other.pick === me.pick ? (pick as Pick) : other.pick].filter((p): p is Activity => !!p && p !== 'any'), dice);
    me.was = other.was = null;
    me.pick = other.pick = m.activity;
    m.news = { kind: 'swapped', who: me.key };
    m.own = false;
    return;
  }
  const changed = me.pick !== null;
  me.was = me.pick;
  me.pick = pick;
  if (changed) me.changedIn = m.round;
  settle(m, all, changed ? me.key : '', dice);
}

/** Something is new: every yes from before is gone. */
export function again(m: Meeting, all: Member[]) {
  m.round++;
  m.countTo = null;
  m.asked = false;
  all.forEach((p) => (p.ready = p.stays = false));
}

/** Do the picks fit? Also asked when somebody comes or goes. */
export function settle(m: Meeting, all: Member[], changedBy = '', dice: Dice = Math.random) {
  m.activity = null;
  m.news = null;
  m.own = false;
  const lead = all.find((p) => p.key === m.lead);
  if (m.lead) {
    if (!lead?.pick) return;
    m.activity = lead.pick === 'any' ? oneOf(ACTIVITIES, dice) : lead.pick;
    m.news = { kind: 'lead', who: lead.key };
    return;
  }
  if (all.length < 2 || all.some((p) => !p.pick)) return;
  const real = [...new Set(all.map((p) => p.pick))].filter((p): p is Activity => p !== 'any');
  if (real.length > 1) return; // different picks, they have to talk
  m.activity = real[0] ?? oneOf(ACTIVITIES, dice);
  const easy = all.find((p) => p.pick === 'any');
  m.news = changedBy ? { kind: 'changed', who: changedBy } : easy ? { kind: 'any', who: easy.key } : { kind: 'jinx', who: '' };
}

/** "I stay with mine." When everybody stays, everybody does their own. */
export function stay(m: Meeting, all: Member[], me: Member, seen: number) {
  if (m.activity || m.own || seen !== m.round || all.length < 2 || all.some((p) => !p.pick)) return;
  me.stays = true;
  if (!all.every((p) => p.stays)) return;
  m.own = true;
  m.round++;
  m.news = { kind: 'own', who: '' };
}

/** "Yes." The first yes in a group is the one of the admin, it asks all the others. */
export function ready(m: Meeting, all: Member[], me: Member, seen: number, now: number) {
  if ((!m.activity && !m.own) || seen !== m.round || all.length < 2) return;
  if (m.lead === me.key) m.asked = true;
  if (m.lead && !m.asked) return;
  me.ready = true;
  if (m.countTo === null && all.filter((p) => p.ready).length * 2 >= all.length) m.countTo = now + GRACE;
}
/** Can it start at this moment? */
export function canStart(m: Meeting, all: Member[], now: number): boolean {
  if ((!m.activity && !m.own) || (m.lead && !m.asked) || !all.some((p) => p.ready)) return false;
  return (all.length > 1 && all.every((p) => p.ready)) || (m.countTo !== null && now >= m.countTo);
}
