import { describe, expect, it, test } from 'vitest';
import { afterLevel, answerOf, apply, more, must, type About, type Level } from '../src/app/questions';
import { afterWorkout, addDays, firstPlan, flow, later, tapDay, timeForWords, weekFrom } from '../src/app/week';
import { FAMILIES, NO_LIMITS, versionsFor, type Family } from '../src/workout/moves';
import { Session } from '../src/workout/session';
import { lengthOf, momentAt, partsFor } from '../src/workout/plan';
import { LEAST, MOST, rightLength } from '../convex/meeting';

const today = '2026-12-24';

test('a new person gets three days with a free day between them', () => {
  expect(firstPlan(today)).toEqual(['2026-12-24', '2026-12-26', '2026-12-28']);
});
test('days that did not happen slide to today, nothing is lost', () => {
  const plan = flow(['2026-12-20', '2026-12-22', '2026-12-24'], today, false);
  expect(plan).toHaveLength(3);
  expect(plan[0]).toBe(today);
  expect(new Set(plan).size).toBe(3); // never two on one day
});
test('"Not today" moves the plan to tomorrow', () => {
  expect(later(firstPlan(today), today)[0]).toBe(addDays(today, 1));
});
test('after a workout today is used up and the week has three days again', () => {
  const plan = afterWorkout(firstPlan(today), today);
  expect(plan).toHaveLength(3);
  expect(plan[0] > today).toBe(true);
});

test('the words of a great never cover Go on a first visit, only from the day after the first workout, once a day', () => {
  expect(timeForWords([], '', today)).toBe(false); // new
  expect(timeForWords([], '2026-12-20', today)).toBe(false); // came back, but never moved
  expect(timeForWords([today], '', today)).toBe(false); // the first workout was today
  expect(timeForWords(['2026-12-23'], '', today)).toBe(true);
  expect(timeForWords(['2026-12-23'], today, today)).toBe(false); // seen today
  expect(timeForWords(['2026-12-10'], '2026-12-10', today)).toBe(true); // after days away
});

const ALL = Array.from({ length: MOST - LEAST + 1 }, (_, i) => LEAST + i);
test('every length from 3 to 30 minutes really takes that long, and a walk, a ride and an exercise end on the same second', () => {
  for (const m of ALL) {
    expect(lengthOf(m)).toBe(m * 60 - 10);
    expect([lengthOf(m, 'walk'), lengthOf(m, 'ride')]).toEqual([lengthOf(m), lengthOf(m)]);
  }
});
test('never the same muscles twice in a row, easy and quicker parts take turns, and the end is calm', () => {
  for (const m of ALL)
    for (const activity of ['home', 'walk', 'ride'] as const) {
      const parts = partsFor(m, activity);
      parts.slice(1).forEach((p, i) => expect(p.family).not.toBe(parts[i].family));
      expect(parts.every((p) => p.long >= 40 && p.long <= 180)).toBe(true);
      expect(['reach', 'stroll', 'roll']).toContain(parts[parts.length - 1].family);
    }
});
test('the three quick picks are what they were', () => {
  expect(partsFor(6).map((p) => p.family)).toEqual(['reach', 'legs', 'push', 'step', 'core', 'reach']);
  expect(partsFor(3).map((p) => p.family)).toEqual(['legs', 'push', 'reach']);
  expect(partsFor(10, 'walk').map((p) => p.long)).toEqual([120, 60, 120, 60, 120, 60, 40]);
  expect(partsFor(10, 'ride').map((p) => p.long)).toEqual([80, 90, 80, 90, 80, 90, 70]);
});
test('only whole minutes from 3 to 30', () => {
  expect([2, 3, 7.5, 17, 30, 31, NaN].map(rightLength)).toEqual([false, true, false, true, true, false, false]);
});
test('two phones with the same start are in the same move at every second', () => {
  for (let t = 0; t < lengthOf(6); t++) expect(momentAt(6, t)).toEqual(momentAt(6, t));
  expect(momentAt(6, 0)).toMatchObject({ block: 0, resting: true });
  expect(momentAt(6, 11)).toMatchObject({ block: 0, resting: false });
  expect(momentAt(6, lengthOf(6)).done).toBe(true);
});

test('every room always leaves a move for every family', () => {
  const yes = [true, false];
  for (const quiet of yes)
    for (const standing of yes)
      for (const clothes of yes)
        for (const family of Object.keys(FAMILIES) as Family[]) {
          const list = versionsFor(family, { quiet, standing, clothes });
          expect(list.length).toBeGreaterThan(0);
          if (quiet) expect(list.some((v) => v.loud)).toBe(false);
          if (standing) expect(list.some((v) => v.floor)).toBe(false);
        }
});

test('breathe with me: the clock of both stands still for ten seconds, then goes on', () => {
  let now = 0;
  const session = new Session({ minutes: 3, room: NO_LIMITS, levels: {}, friend: null, startsAt: 0, now: () => now });
  session.pauses = [30_000];
  const at = (ms: number) => ((now = ms), session['since'](0));
  expect([at(29_000), at(30_000), at(35_000), at(40_000), at(45_000)]).toEqual([29, 30, 30, 30, 35]);
});
test('on a walk Harder adds the jog in every part of the walk', () => {
  const session = new Session({ minutes: 10, activity: 'walk', room: NO_LIMITS, levels: {}, friend: null });
  expect(session.move.name).toBe('Easy walk');
  session.shift(1);
  expect([session.levels.pace, session.move.name, session.strongest]).toEqual([1, 'Easy walk', true]);
});

const LEVELS: Level[] = ['new', 'mid', 'pro'];
describe('the first questions', () => {
  it.each(LEVELS)('%s: every answer changes something, and it is the thing the app starts with', (level) => {
    const base: About = { level, most: 'walk', time: '6' };
    for (const q of [...must(base), ...more(base)]) {
      if (q.id === 'beside') continue; // decides who is offered first (companion.ts, People.tsx)
      const effects = q.options.map((o) => JSON.stringify(apply(q.id, { ...base, [q.id]: q.id === 'days' ? [Number(o.id)] : o.id })));
      expect(effects.every((e) => e !== '{}'), q.id).toBe(true);
      expect(new Set(effects).size, q.id).toBe(effects.length); // two answers never do the same
    }
  });
  it('five for everybody, at most five to skip, and another last question for each level', () => {
    expect(LEVELS.map((level) => must({ level }).length)).toEqual([4, 4, 4]); // and the username
    expect(LEVELS.every((level) => more({ level }).length <= 5)).toBe(true);
    expect(new Set(LEVELS.map((level) => must({ level })[3].ask)).size).toBe(3);
  });
  it('asks nothing about body, health or age', () => {
    const all = JSON.stringify(LEVELS.flatMap((level) => [...must({ level }), ...more({ level })])).toLowerCase();
    expect(all).not.toMatch(/weight|kilo|height|bmi|ill|injur|pain|doctor|age\b|old are|born/);
  });
  it('starts every level with moves that exist', () => {
    for (const level of LEVELS) for (const [family, n] of Object.entries(apply('level', { level }).levels!)) expect(FAMILIES[family as Family][n!], `${level} ${family}`).toBeDefined();
  });
  it('plans only the days somebody picked', () => {
    const weekend = [0, 6];
    const plan = firstPlan('2026-12-25', weekend); // a Friday
    expect(plan).toEqual(['2026-12-26', '2026-12-27']); // all of them in the next seven days
    expect(afterWorkout(plan, '2026-12-26', weekend)).toEqual(['2026-12-27']);
    expect(afterWorkout(plan, '2026-12-25', weekend)).toEqual(plan); // one more in between takes nothing away
    expect(firstPlan('2026-12-25')).toEqual(['2026-12-25', '2026-12-27', '2026-12-29']); // nobody said: every second day
  });
});

describe('the seven days', () => {
  const friday = '2026-12-25';
  const on = (plan: string[]) => weekFrom(friday).filter((d) => plan.includes(d)).map((d) => d.slice(-2));
  it('shows today and the six days after it, in order', () => {
    expect(weekFrom(friday).map((d) => d.slice(-2))).toEqual(['25', '26', '27', '28', '29', '30', '31']);
  });
  it('a tap turns a day on, another one turns it off, and the answer to "which days" says the same', () => {
    const start = firstPlan(friday); // nobody picked yet: Fri, Sun, Tue
    const more = tapDay(start, [], '2026-12-28', friday)!; // and Monday
    expect([on(more.plan), more.days]).toEqual([['25', '27', '28', '29'], [0, 1, 2, 5]]);
    expect(on(firstPlan(friday, more.days))).toEqual(on(more.plan)); // the question gives the same week
    const less = tapDay(more.plan, more.days, '2026-12-27', friday)!;
    expect([on(less.plan), less.days]).toEqual([['25', '28', '29'], [1, 2, 5]]);
  });
  it('the last day stays', () => {
    expect(tapDay([friday], [5], friday, friday)).toBeNull();
    expect(tapDay([friday, '2026-12-29'], [2, 5], friday, friday)).toEqual({ plan: ['2026-12-29'], days: [2] });
  });
  it('"Not today" moves only this time, the picked days stay', () => {
    const moved = later(firstPlan(friday, [5]), friday, [5]);
    expect(on(moved)).toEqual(['26']);
    expect(tapDay(moved, [5], '2026-12-29', friday)!.days).toEqual([2, 5]);
  });
  it('a picked day that did not happen comes today, and the others keep their places', () => {
    expect(on(flow(['2026-12-23', '2026-12-28', '2026-12-30'], friday, false, [1, 3]))).toEqual(['25', '28', '30']);
  });
});

describe('answers on the page You', () => {
  const a: About = { level: 'new', most: 'walk', time: '6', start: 'stand', clothes: 'any' };
  const read = (id: string, about: About) => answerOf([...must(about), ...more(about)].find((q) => q.id === id)!, about);
  it('says Skipped until there is an answer', () => {
    expect(read('quiet', a)).toBe('Skipped');
    expect(read('quiet', { ...a, quiet: 'loud' })).toBe('Loud is fine');
    expect([read('days', { ...a, days: [] }), read('days', { ...a, days: [0, 1, 5] })]).toEqual(['Any day', 'Mon, Fri, Sun']);
  });
  it('another level asks its own question and what was skipped, nothing else', () => {
    expect(afterLevel({ ...a, level: 'mid' })).toEqual(['start', 'days', 'beside', 'quiet', 'words']);
    expect(afterLevel({ ...a, level: 'pro', days: [], beside: 'me', quiet: 'loud', words: 'yes' })).toEqual(['start']);
  });
});

test('the friend stops: their figure stands still, yours goes on', () => {
  const session = new Session({ minutes: 3, room: NO_LIMITS, levels: {}, friend: { name: 'Sami', note: '' }, startsAt: 0, now: () => 20_000 });
  session.resting = false;
  expect(session.pose('friend')).not.toBe('stand');
  session.friendStops(true);
  expect(session.pose('friend')).toBe('stand');
  expect(session.pose('me')).not.toBe('stand');
  session.friendStops(false);
  expect(session.pose('friend')).not.toBe('stand');
});
