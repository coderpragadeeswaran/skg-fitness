/* The plan that moves. Three easy days a week. A day that did not happen is not a missed day:
   it slides to today, the others make room, and nobody says a word. */

export type Day = string; // '2026-12-24'
const MS = 86_400_000;
const PER_WEEK = 3;
const GAP = 2; // days from one workout to the next

export const dayOf = (d: Date): Day => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const toDate = (day: Day) => new Date(day + 'T12:00:00');
export const addDays = (day: Day, n: number): Day => dayOf(new Date(toDate(day).getTime() + n * MS));
export const daysBetween = (a: Day, b: Day) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / MS);

export const firstPlan = (today: Day): Day[] => Array.from({ length: PER_WEEK }, (_, i) => addDays(today, i * GAP));

/** Slides everything that lies in the past to today and keeps at least one day between two workouts where it can. */
export function flow(plan: Day[], today: Day, doneToday: boolean): Day[] {
  const earliest = doneToday ? addDays(today, 1) : today;
  const out: Day[] = [];
  for (const day of [...plan].sort()) {
    const last = out[out.length - 1];
    let next = day < earliest ? earliest : day;
    if (last && daysBetween(last, next) < 1) next = addDays(last, GAP);
    out.push(next);
  }
  while (out.length < PER_WEEK) out.push(out.length ? addDays(out[out.length - 1], GAP) : addDays(earliest, doneToday ? GAP - 1 : 0));
  return out.slice(0, PER_WEEK);
}

/** A workout was done today: the nearest plan day is used up, a new one joins at the end. */
export const afterWorkout = (plan: Day[], today: Day): Day[] => flow([...plan].sort().slice(1), today, true);

/** "Can't today?": this one moves by a day, later ones only when they would be on the same day. */
export const later = (plan: Day[], today: Day): Day[] => flow(plan.map((d) => (d <= today ? addDays(today, 1) : d)), addDays(today, 1), false);

export function dayName(day: Day, today: Day, long = true): string {
  const n = daysBetween(today, day);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  return toDate(day).toLocaleDateString('en-GB', { weekday: long ? 'long' : 'short' });
}

/** The words of a great lie over the page once a day, but only for people who come back: they moved at least once, on an earlier day.
    A first visit goes straight to Go. moved = the days with a workout, shown = the last day with such words. */
export const timeForWords = (moved: Day[], shown: Day, today: Day) => shown !== today && moved.some((d) => d < today);
