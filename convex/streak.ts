/* The rules of a streak between two friends. Only thinking, no database: friends.ts uses them, and the tests.
   Both send something on the same day: one more. The two may live in different time zones, so a day is a date on the
   calendar, not 24 hours: "Dec 26" of the one and "Dec 26" of the other belong together, even when they are hours apart.
   So everybody always has their own whole day, from midnight to midnight at home. */

/** What a missed day does. 'sleeps': the number waits and goes on when both send again. 'ends': it begins at zero, like Snapchat. */
export const MISSED = 'sleeps' as 'sleeps' | 'ends';

export interface Streak {
  days: number;
  last: string; // the last day on which both sent, '' = never
  one: string[]; // the last days on which the first of the two sent
  two: string[];
}
const DAY = 86_400_000;

/** The date where somebody lives. zone = minutes ahead of London time, India is 330. The server uses its own clock, so nobody can send for tomorrow. */
export const dayAt = (now: number, zone = 0) => new Date(now + Math.max(-720, Math.min(840, zone)) * 60_000).toISOString().slice(0, 10);
export const dayAfter = (day: string) => new Date(Date.parse(day) + DAY).toISOString().slice(0, 10);

/** One of the two sent something on their `day`. */
export function sent(s: Streak, side: 'one' | 'two', day: string): Streak {
  const next = { ...s, [side]: [...new Set([...s[side], day])].sort().slice(-3) };
  const both = next.one.includes(day) && next.two.includes(day);
  if (!both || day <= s.last) return next;
  const missed = s.last !== '' && day > dayAfter(s.last);
  return { ...next, last: day, days: missed && MISSED === 'ends' ? 1 : s.days + 1 };
}

/** Is the next day over for both, without a picture from both? */
export function overdue(s: Streak, dayOne: string, dayTwo: string) {
  const latest = dayOne < dayTwo ? dayOne : dayTwo;
  return s.days > 0 && latest > dayAfter(s.last);
}
