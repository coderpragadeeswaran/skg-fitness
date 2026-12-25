/* The plan that moves. Three easy days a week, or the days somebody picked. A day that did not happen is not a missed day:
   it slides to today, the others make room, and nobody says a word. */

export type Day = string; // '2026-12-24'
const MS = 86_400_000;
const PER_WEEK = 3; // as long as nobody picked days
const WEEK = 7;
const GAP = 2; // days from one workout to the next

export const dayOf = (d: Date): Day => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const toDate = (day: Day) => new Date(day + 'T12:00:00');
export const addDays = (day: Day, n: number): Day => dayOf(new Date(toDate(day).getTime() + n * MS));
export const daysBetween = (a: Day, b: Day) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / MS);

/** The next day for a workout after this one: two days later, or the next day of the week that fits (0 = Sunday), if somebody said which. */
function after(day: Day, fits: number[]): Day {
  if (!fits.length) return addDays(day, GAP);
  let next = addDays(day, 1);
  while (!fits.includes(toDate(next).getDay())) next = addDays(next, 1);
  return next;
}
/** Adds days at the end: all the picked ones of the next seven days, or up to three. There is always at least one. */
function fill(plan: Day[], first: Day, today: Day, fits: number[]): Day[] {
  const out = plan.length ? [...plan] : [first];
  const room = (next: Day) => (fits.length ? daysBetween(today, next) < WEEK : out.length < PER_WEEK);
  for (let next = after(out[out.length - 1], fits); room(next); next = after(next, fits)) out.push(next);
  return out;
}
export const firstPlan = (today: Day, fits: number[] = []): Day[] => fill([], fits.length ? after(addDays(today, -1), fits) : today, today, fits);

/** Slides everything that lies in the past to today and keeps at least one day between two workouts where it can. */
export function flow(plan: Day[], today: Day, doneToday: boolean, fits: number[] = []): Day[] {
  const earliest = doneToday ? addDays(today, 1) : today;
  const out: Day[] = [];
  for (const day of [...plan].sort()) {
    const last = out[out.length - 1];
    let next = day < earliest ? earliest : day;
    if (last && daysBetween(last, next) < 1) next = after(last, fits);
    out.push(next);
  }
  return fill(fits.length ? out : out.slice(0, PER_WEEK), doneToday ? after(today, fits) : today, today, fits);
}

/** A workout was done today: the nearest plan day is used up, a new one joins at the end. Days that somebody picked stay, also after one more in between. */
export const afterWorkout = (plan: Day[], today: Day, fits: number[] = []): Day[] => {
  const [next, ...rest] = [...plan].sort();
  return flow(fits.length && next > today ? plan : rest, today, true, fits);
};

/** Today and the six days after it. */
export const weekFrom = (today: Day): Day[] => Array.from({ length: WEEK }, (_, i) => addDays(today, i));
/** A tap on a day of the week: it is on or off from now on. days = the days of the week that somebody picked. null = it was the last one, and it stays. */
export function tapDay(plan: Day[], days: number[], day: Day, today: Day): { plan: Day[]; days: number[] } | null {
  const weekday = (d: Day) => toDate(d).getDay();
  const now = weekFrom(today).filter((d) => plan.includes(d));
  const on = now.includes(day);
  if (on && now.length === 1) return null;
  const left = on ? plan.filter((d) => d !== day) : [...plan, day].sort();
  const before = days.length ? days : now.map(weekday); // nobody picked before: what stands there is the start
  const mine = on ? before.filter((d) => d !== weekday(day)) : [...new Set([...before, weekday(day)])];
  return { plan: left, days: (mine.length ? mine : left.map(weekday)).sort() };
}

/** "Can't today?": this one moves by a day, later ones only when they would be on the same day. */
export const later = (plan: Day[], today: Day, fits: number[] = []): Day[] => flow(plan.map((d) => (d <= today ? addDays(today, 1) : d)), addDays(today, 1), false, fits);

export function dayName(day: Day, today: Day): string {
  const n = daysBetween(today, day);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  return toDate(day).toLocaleDateString('en-GB', { weekday: 'long' });
}

/** The words of a great lie over the page once a day, but only for people who come back: they moved at least once, on an earlier day.
    A first visit goes straight to Go. moved = the days with a workout, shown = the last day with such words. */
export const timeForWords = (moved: Day[], shown: Day, today: Day) => shown !== today && moved.some((d) => d < today);
