/* The four practice friends, played against the real rules in /convex, and the rule that they stay out of everything that is for real people. */
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { PRACTICE } from '../src/app/people';
import { closePractice, isPractice, openPractice, practiceCode, practiceWire, usePractice } from '../src/together/practice';
import type { Pick, RoomView } from '../src/together/types';

beforeEach(() => void vi.useFakeTimers({ now: new Date('2026-12-25T10:00:00Z') }));
afterEach(() => (closePractice(), void vi.useRealTimers()));

const key = 'you';
/** You ask one of them and wait until they are in the room. */
async function tryWith(id: string) {
  const friend = PRACTICE.find((p) => p.id === id)!;
  const code = practiceCode(id);
  await openPractice(friend, 3, key);
  const call = (fn: string, more: object = {}) => practiceWire.run('rooms:' + fn, { code, key, ...more });
  await call('join', { name: 'You' });
  const room = () => practiceWire.read<RoomView>('rooms:view', { code, key });
  const wait = async (seconds: number) => {
    for (let i = 0; i < seconds * 4; i++) {
      await vi.advanceTimersByTimeAsync(250);
      if (i % 20 === 0) await call('tell'); // the page says "I am here"
    }
  };
  const press = async (fn: string, more: object = {}) => call(fn, { round: (await room()).round, ...more });
  const them = async () => (await room()).people.find((p) => !p.me)!;
  return { friend, room, wait, them, call, pick: (pick: Pick) => press('choose', { pick }), stay: () => press('stay'), yes: () => press('ready') };
}

test('the request is open for three seconds, then a yes, then the friend is in the room', async () => {
  const { room, wait } = await tryWith('arun');
  await wait(2);
  expect([usePractice.getState().ask, (await room()).people.length]).toEqual(['open', 1]);
  await wait(1.5);
  expect(usePractice.getState().ask).toBe('yes');
  await wait(2);
  expect((await room()).people.map((p) => p.name)).toEqual(['You', 'Arun']);
});
test('nobody is rushed: the friend picks only after you', async () => {
  const { them, wait } = await tryWith('arun');
  await wait(30);
  expect((await them()).picked).toBe(false);
});
test.each(['home', 'walk', 'ride'] as const)('Arun picks the same, %s: Jinx, and it starts after both said yes', async (what) => {
  const { room, wait, pick, yes } = await tryWith('arun');
  await wait(5);
  await pick(what);
  await wait(2);
  expect(await room()).toMatchObject({ activity: what, news: { kind: 'jinx' }, startsAt: null });
  await wait(10);
  expect((await room()).startsAt).toBeNull(); // waits for your yes
  await yes();
  await wait(2);
  const { startsAt, people } = await room();
  expect(startsAt).toBeGreaterThan(Date.now());
  expect(people.every((p) => p.ready)).toBe(true);
});
test('Meera wants something else and changes for you when you stay', async () => {
  const { room, wait, pick, stay, them } = await tryWith('meera');
  await wait(5);
  await pick('home');
  await wait(2);
  expect([(await room()).activity, (await them()).pick]).toEqual([null, 'walk']);
  await stay();
  await wait(2.5);
  expect(await room()).toMatchObject({ activity: 'home', news: { kind: 'changed', who: (await them()).id } });
});
test('or you change to what Meera wants', async () => {
  const { room, wait, pick } = await tryWith('meera');
  await wait(5);
  await pick('walk');
  await wait(2);
  await pick('ride');
  expect(await room()).toMatchObject({ activity: 'ride', news: { kind: 'changed' } });
});
test('Tomas changes in the same moment as you: swapped', async () => {
  const { room, wait, pick } = await tryWith('tomas');
  await wait(5);
  await pick('home');
  await wait(2);
  await pick('walk');
  const now = await room();
  expect(now.news?.kind).toBe('swapped');
  expect(['home', 'walk']).toContain(now.activity);
  expect(new Set(now.people.map((p) => p.pick)).size).toBe(1);
});
test('Tomas stays when you stay: each does their own, with one start', async () => {
  const { room, wait, pick, stay, yes } = await tryWith('tomas');
  await wait(5);
  await pick('home');
  await wait(2);
  await stay();
  await wait(2.5);
  expect(await room()).toMatchObject({ own: true, news: { kind: 'own' } });
  await yes();
  await wait(2);
  expect((await room()).startsAt).not.toBeNull();
});
test('Amara is late: the five seconds run, it starts with you, then she hops in', async () => {
  const { room, wait, pick, yes, them, call } = await tryWith('amara');
  await wait(5);
  await pick('ride');
  await wait(2);
  await yes();
  await wait(4);
  expect((await room()).startsAt).toBeNull();
  await wait(1.25);
  await call('go'); // your phone says that the five seconds are over
  expect([(await room()).startsAt !== null, (await them()).ready]).toEqual([true, false]);
  await wait(2);
  expect((await them()).ready).toBe(true);
  expect(Date.now()).toBeLessThan((await room()).startsAt!); // before the first second
});
test('in the workout: here all the time, a move for each other, done together, high five', async () => {
  const { room, wait, pick, yes, them, call } = await tryWith('arun');
  await wait(5);
  await pick('home');
  await wait(2);
  await yes();
  await wait(2);
  const start = (await room()).startsAt!;
  await wait((start - Date.now()) / 1000 + 51); // the rest before the second move
  expect((await them()).offer).toEqual({ block: 1, moves: ['Wall push-up', 'Knee push-up'] });
  await call('offer', { block: 1, moves: ['Wall push-up', 'Knee push-up'] });
  await wait(4);
  expect((await room()).people.find((p) => p.me)!.gift).toEqual({ block: 1, move: 'Wall push-up' });
  await call('give', { move: 'Knee push-up' });
  await wait((start - Date.now()) / 1000 + 173);
  expect(await them()).toMatchObject({ done: true, five: true });
  expect(Date.now() - (await them() as unknown as { seen: number }).seen).toBeLessThan(20_000);
});

test('groups, the wall, friends and streaks are only for real people', async () => {
  await tryWith('arun');
  for (const fn of ['groups:create', 'groups:invite', 'friends:add', 'friends:send', 'wall:add', 'asks:ask', 'phones:claim', 'phones:hello', 'live:share'])
    await expect(practiceWire.run(fn, { key: 'practice' }), fn).rejects.toThrow('only for trying');
  await expect(practiceWire.read('phones:online', { key })).rejects.toThrow('only for trying');
});
test('a real room never has the code of a practice room', () => {
  expect(PRACTICE.map((p) => isPractice(practiceCode(p.id)))).toEqual([true, true, true, true]);
  expect(isPractice('K7PQM')).toBe(false);
});
