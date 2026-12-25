/* The server functions, run against Convex's own test server (convex-test). */
import { convexTest } from 'convex-test';
import { anyApi } from 'convex/server';
import { afterEach, expect, test, vi } from 'vitest';
import schema from '../convex/schema';

// convex-test looks for this folder to know where the functions live
const modules = { ...import.meta.glob('../convex/*.ts'), '../convex/_generated/api.js': async () => ({}) };
const { rooms, wall, asks, groups, phones } = anyApi;
afterEach(() => void vi.useRealTimers());
const server = () => convexTest(schema, modules);

/** Two or more people in one room. Everybody is a function that calls the server as this phone. */
async function meeting(...names: string[]) {
  const t = server();
  const code: string = await t.mutation(rooms.create, { minutes: 6 });
  const people = [];
  for (const name of names) {
    const me = { code, key: 'phone-' + name };
    await t.mutation(rooms.join, { ...me, name });
    const view = () => t.query(rooms.view, me);
    // presses like a person: with the round that is on the screen, or an older one
    const press = async (fn: string, more: object = {}, round?: number) => t.mutation(rooms[fn], { ...me, ...more, round: round ?? (await view()).round });
    people.push({ me, view, pick: (pick: string, round?: number) => press('choose', { pick }, round), stay: () => press('stay'), ready: (round?: number) => press('ready', {}, round) });
  }
  return { t, code, people };
}

test('the same pick: Jinx, and it starts only when both said yes', async () => {
  const { people: [asha, ben], t, code } = await meeting('Asha', 'Ben');
  await asha.pick('walk');
  const early = (await ben.view()).people.find((p: { me: boolean }) => !p.me);
  expect(early).toMatchObject({ name: 'Asha', picked: true, pick: null }); // that she picked, but not what
  await ben.pick('walk');
  expect(await ben.view()).toMatchObject({ activity: 'walk', news: { kind: 'jinx' }, startsAt: null });
  await asha.ready();
  expect((await ben.view()).startsAt).toBeNull();
  await ben.ready();
  const [a, b] = [await asha.view(), await ben.view()];
  expect(a.startsAt).toBeGreaterThan(Date.now());
  expect(b.startsAt).toBe(a.startsAt);
  expect(JSON.stringify(b)).not.toContain('phone-Asha'); // nobody sees the secret of another phone
  // a second start changes nothing
  await t.mutation(rooms.ready, { ...asha.me, round: a.round });
  expect((await t.query(rooms.view, { code, key: 'x' })).startsAt).toBe(a.startsAt);
});
test('different picks: one changes, or both stay with their own', async () => {
  const { people: [asha, ben] } = await meeting('Asha', 'Ben');
  await asha.pick('walk');
  await ben.pick('home');
  expect(await asha.view()).toMatchObject({ activity: null, own: false });
  await asha.ready(); // too early, nothing is agreed
  expect((await asha.view()).people.some((p: { ready: boolean }) => p.ready)).toBe(false);
  await ben.stay();
  expect((await asha.view()).people.find((p: { me: boolean }) => !p.me)).toMatchObject({ pick: 'home', stays: true });
  await asha.pick('home');
  const a = await asha.view();
  expect(a).toMatchObject({ activity: 'home', news: { kind: 'changed' } });
  expect(a.news.who).toBe(a.people.find((p: { me: boolean }) => p.me).id);
  await asha.pick('ride');
  await asha.stay();
  await ben.stay();
  expect(await ben.view()).toMatchObject({ activity: null, own: true, news: { kind: 'own' } });
  await ben.ready();
  await asha.ready();
  expect((await ben.view()).startsAt).not.toBeNull();
});
test('both change at the same moment: they swapped, so the app takes one of the two', async () => {
  const { people: [asha, ben] } = await meeting('Asha', 'Ben');
  await asha.pick('walk');
  await ben.pick('home');
  const { round } = await asha.view(); // both look at this
  await asha.pick('home', round);
  await ben.pick('walk', round);
  const v = await ben.view();
  expect(v.news.kind).toBe('swapped');
  expect(['walk', 'home']).toContain(v.activity);
  // but when Ben saw that she changed, it is just another wish
  await ben.pick('ride');
  expect(await ben.view()).toMatchObject({ activity: null, news: null });
});
test('"You choose" takes the pick of the other one', async () => {
  const { people: [asha, ben] } = await meeting('Asha', 'Ben');
  await asha.pick('any');
  await ben.pick('ride');
  expect(await asha.view()).toMatchObject({ activity: 'ride', news: { kind: 'any' } });
  // a yes for an older screen does not count
  const { round } = await asha.view();
  await ben.pick('walk');
  await asha.ready(round);
  expect((await ben.view()).people.some((p: { ready: boolean }) => p.ready)).toBe(false);
});
test('somebody leaves: the other one waits and nothing starts', async () => {
  const { t, people: [asha, ben] } = await meeting('Asha', 'Ben');
  await asha.pick('walk');
  await ben.pick('walk');
  await ben.ready();
  await t.mutation(rooms.leave, asha.me);
  expect(await ben.view()).toMatchObject({ startsAt: null, activity: null, gone: ['Asha'] });
  // she comes back and picks again
  await t.mutation(rooms.join, { ...asha.me, name: 'Asha' });
  await asha.pick('walk');
  expect(await ben.view()).toMatchObject({ activity: 'walk' });
});
test('three friends: all have to agree and all have to say yes', async () => {
  const { people: [a, b, c] } = await meeting('Asha', 'Ben', 'Cleo');
  await a.pick('walk');
  await b.pick('walk');
  expect((await a.view()).activity).toBeNull();
  await c.pick('any');
  expect((await a.view()).activity).toBe('walk');
  await a.ready();
  await b.ready();
  expect((await a.view()).startsAt).toBeNull();
  await c.ready();
  expect((await a.view()).startsAt).not.toBeNull();
});
test('"Can we start?" Half said yes: five seconds for the others, then it starts without them', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: 1_800_000_000_000 });
  const { t, people } = await meeting('Asha', 'Ben', 'Cleo', 'Dev', 'Eli');
  const [a, b, c, d] = people;
  for (const p of people) await p.pick('walk');
  await a.ready();
  await b.ready();
  expect((await a.view()).countTo).toBeNull(); // two of five
  await c.ready();
  const { countTo } = await a.view();
  expect(countTo - Date.now()).toBeGreaterThan(4900);
  vi.setSystemTime(countTo - 50);
  await t.mutation(rooms.go, a.me); // a phone with a fast clock cannot cheat
  expect((await a.view()).startsAt).toBeNull();
  vi.setSystemTime(countTo);
  await t.mutation(rooms.go, a.me);
  const v = await d.view();
  expect(v.startsAt).toBeGreaterThan(countTo);
  expect(v.people.filter((p: { ready: boolean }) => p.ready).map((p: { name: string }) => p.name)).toEqual(['Asha', 'Ben', 'Cleo']);
  await t.mutation(rooms.hop, d.me); // late, but welcome
  expect((await a.view()).people.filter((p: { ready: boolean }) => p.ready)).toHaveLength(4);
});
test('somebody changes their mind in the five seconds: every yes is asked again', async () => {
  const { people: [asha, ben] } = await meeting('Asha', 'Ben');
  await asha.pick('walk');
  await ben.pick('walk');
  await asha.ready();
  expect((await ben.view()).countTo).not.toBeNull();
  await ben.pick('ride');
  expect(await asha.view()).toMatchObject({ countTo: null, activity: null });
  expect((await asha.view()).people.some((p: { ready: boolean }) => p.ready)).toBe(false);
});
test('a stranger to the room cannot press anything', async () => {
  const { t, code, people: [asha] } = await meeting('Asha', 'Ben');
  await t.mutation(rooms.choose, { code, key: 'somebody', pick: 'walk', round: 0 });
  await t.mutation(rooms.go, { code, key: 'somebody' });
  expect(await asha.view()).toMatchObject({ round: 0, startsAt: null });
});
test('a finished workout stays, so a friend can do it later beside it', async () => {
  const { t, people: [asha, ben] } = await meeting('Asha', 'Ben');
  await t.mutation(rooms.tell, { ...asha.me, done: true });
  expect((await ben.view()).runs[0].name).toBe('Asha');
});
test('wrong codes give nothing', async () => {
  expect(await server().query(rooms.view, { code: 'NOONE', key: 'x' })).toBeNull();
});

test('"Move with me" asks first. One no is enough for the day', async () => {
  const t = server();
  await t.mutation(phones.hello, { key: 'b', name: 'Ben' });
  await t.mutation(wall.add, { text: 'Did the stretch.', name: 'Ben', key: 'b', scene: '' });
  const [post] = (await t.query(wall.feed, { key: 'a', phones: [], lonely: null, all: null })).posts;
  const { code } = await t.mutation(asks.ask, { key: 'a', name: 'Asha', minutes: 6, post: post.id });
  const [got] = (await t.query(asks.inbox, { key: 'b' })).asks;
  expect(got).toMatchObject({ name: 'Asha', mine: false, stranger: true, answer: 'open', code });
  await t.mutation(asks.answer, { key: 'a', id: got.id, say: 'yes' }); // she cannot answer for him
  expect((await t.query(asks.inbox, { key: 'a' })).asks[0]).toMatchObject({ name: 'Ben', mine: true, answer: 'open' });
  await t.mutation(asks.answer, { key: 'b', id: got.id, say: 'no' });
  expect(await t.mutation(asks.ask, { key: 'a', name: 'Asha', minutes: 6, post: post.id })).toMatchObject({ code: '', why: 'no' });
  expect(JSON.stringify(await t.query(asks.inbox, { key: 'b' }))).not.toContain('"a"');
});

test('a group: invite, plan, answers, the call, and the admin asks for the start', async () => {
  const t = server();
  const phone = async (key: string, name: string) => {
    const code = await t.mutation(rooms.create, { minutes: 3 });
    await t.mutation(rooms.join, { code, key, name });
    return (await t.query(rooms.view, { code, key })).people[0].id as string;
  };
  const ben = await phone('b', 'Ben');
  const cleo = await phone('c', 'Cleo');
  const code: string = await t.mutation(groups.create, { key: 'a', name: 'Asha', title: 'Evening walkers' });
  await t.mutation(groups.invite, { key: 'a', code, phones: [ben, cleo] });
  await t.mutation(groups.invite, { key: 'b', code, phones: [ben] }); // only the admin invites
  expect((await t.query(asks.inbox, { key: 'b' })).groups[0]).toMatchObject({ name: 'Evening walkers', from: 'Asha', joined: false });
  for (const [key, name] of [['b', 'Ben'], ['c', 'Cleo']]) await t.mutation(groups.join, { key, code, name });
  const at = Date.now() + 3_600_000;
  await t.mutation(groups.plan, { key: 'b', code, at, text: 'Mine', activity: 'home', minutes: 3 }); // no, he is not the admin
  await t.mutation(groups.plan, { key: 'a', code, at, text: 'By the lake', activity: 'walk', minutes: 10 });
  await t.mutation(groups.coming, { key: 'b', code, yes: true });
  await t.mutation(groups.coming, { key: 'c', code, yes: false });
  const v = await t.query(groups.view, { key: 'c', code });
  expect(v.plan.text).toBe('By the lake');
  expect(v.members.map((m: { coming: boolean }) => m.coming)).toEqual([true, true, false]);

  const room: string = await t.mutation(groups.call, { key: 'a', code, activity: 'walk', minutes: 10 });
  expect((await t.query(asks.inbox, { key: 'b' })).groups[0].call.room).toBe(room);
  for (const key of ['a', 'b', 'c']) await t.mutation(rooms.join, { code: room, key, name: key });
  const look = () => t.query(rooms.view, { code: room, key: 'b' });
  expect(await look()).toMatchObject({ activity: 'walk' });
  await t.mutation(rooms.choose, { code: room, key: 'b', pick: 'ride', round: 0 }); // the admin picks
  const yes = (key: string) => t.mutation(rooms.ready, { code: room, key, round: 0 });
  await yes('b'); // nobody asked yet
  expect(await look()).toMatchObject({ activity: 'walk', asked: false, startsAt: null, countTo: null });
  await yes('a'); // the admin asks "Can we start?"
  await yes('b');
  expect(await look()).toMatchObject({ asked: true, startsAt: null });
  await yes('c');
  expect((await look()).startsAt).toBeGreaterThan(Date.now());

  await t.mutation(groups.remove, { key: 'a', code, phone: cleo });
  await t.mutation(groups.leave, { key: 'a', code });
  expect(await t.query(groups.view, { key: 'b', code })).toMatchObject({ admin: true, members: [{ name: 'b', admin: true }] });
  await t.mutation(groups.leave, { key: 'b', code });
  expect(await t.query(groups.view, { key: 'b', code })).toBeNull();
});

test('the wall: post, two reports hide it, only the writer takes it down', async () => {
  const t = server();
  const look = async (key: string) => (await t.query(wall.feed, { key, phones: [], lonely: null, all: null })).posts;
  await t.mutation(wall.add, { text: 'Did the stretch. Only the stretch.', name: 'Asha', key: 'a', scene: 'liked12' });
  const [post] = await look('b');
  expect(post).toMatchObject({ who: 'Asha', mine: false, scene: 'liked12' });
  await t.mutation(wall.takeDown, { id: post.id, key: 'b' });
  expect(await look('b')).toHaveLength(1);
  await t.mutation(wall.report, { id: post.id, key: 'b' });
  await t.mutation(wall.report, { id: post.id, key: 'b' }); // the same person counts once
  expect(await look('b')).toHaveLength(0);
  expect(await look('c')).toHaveLength(1);
  await t.mutation(wall.report, { id: post.id, key: 'c' });
  expect(await look('d')).toHaveLength(0);
});
test('the wall with 3000 posts: small pages, no post twice, none left out', async () => {
  const t = server();
  const friend = await t.run((ctx) => ctx.db.insert('phones', { key: 'friend', name: 'Ben', seen: 0, last: null }));
  await t.run(async (ctx) => {
    for (let i = 0; i < 3000; i++)
      await ctx.db.insert('notes', { key: i === 701 ? 'friend' : 'p' + i, who: 'P' + i, text: 'Post ' + i, scene: '', shown: i % 50 !== 0, answered: i % 3 !== 0, reports: [], cheers: [] });
  });
  const seen: string[] = [];
  let page = { lonely: null as number | null, all: null as number | null, end: false, posts: [] as { id: string; who: string; near: boolean }[] };
  for (let n = 0; !page.end; n++) {
    page = await t.query(wall.feed, { key: 'me', phones: [friend], lonely: page.lonely, all: page.all });
    if (n === 0) expect(page.posts[0]).toMatchObject({ who: 'P701', near: true }); // the friend comes first
    expect(page.posts.length).toBeLessThanOrEqual(10);
    seen.push(...page.posts.map((p) => p.who));
  }
  // the friend's post was shown at the start and comes again far below: the app drops it there
  const once = new Set(seen);
  expect(seen.filter((w) => w !== 'P701')).toHaveLength(once.size - 1);
  expect(once.size).toBe(2940); // 3000 without the 60 hidden ones
}, 60_000);

test('friends and a streak: only after a yes, counted for each pair, the picture only for the two and gone after a day', async () => {
  vi.useFakeTimers({ now: new Date('2026-12-26T03:00:00Z'), toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  const t = server();
  const { friends } = anyApi;
  const zone = { a: 330, b: -300, c: 0 }; // Madurai, New York, London
  const id: Record<string, string> = {};
  for (const [key, name] of [['a', 'Asha'], ['b', 'Ben'], ['c', 'Cleo']]) await t.mutation(phones.hello, { key, name, zone: zone[key as 'a'] });
  await t.run(async (ctx) => (await ctx.db.query('phones').take(9)).forEach((p) => (id[p.key] = p._id)));
  const see = async (key: string, who: string) => (await t.query(asks.inbox, { key })).friends.find((f: { phone: string }) => f.phone === id[who]);
  const send = (key: 'a' | 'b', to: string[], more = {}) => t.mutation(friends.send, { key, name: key, phones: to.map((x) => id[x]), scene: 'ridge1', did: 'Walk', minutes: 10, zone: zone[key], ...more });
  const go = (time: string) => vi.setSystemTime(new Date(time));

  await t.mutation(friends.add, { key: 'a', name: 'Asha', phone: id.b });
  await t.mutation(friends.add, { key: 'a', name: 'Asha', phone: id.b }); // twice is once
  expect(await send('a', ['b'])).toBe(0); // no yes yet
  expect((await see('b', 'a')).state).toBe('asks');
  await t.mutation(friends.add, { key: 'b', name: 'Ben', phone: id.a });
  await t.mutation(friends.add, { key: 'c', name: 'Cleo', phone: id.a });
  await t.mutation(friends.add, { key: 'a', name: 'Asha', phone: id.c });

  // it is Dec 26 for Asha and still Dec 25 for Ben. His 25 does not count for her 26, his 26 does
  const picture = 'data:image/jpeg;base64,AAAA';
  expect(await send('a', ['b', 'c'], { picture })).toBe(2);
  expect(await see('a', 'b')).toMatchObject({ state: 'yes', sent: true, got: false, days: 0 });
  go('2026-12-26T04:30:00Z');
  await send('b', ['a']);
  expect((await see('a', 'b')).days).toBe(0);
  go('2026-12-26T15:00:00Z');
  await send('b', ['a']);
  expect(await see('b', 'a')).toMatchObject({ days: 1, sent: true, got: true });
  expect((await see('a', 'c')).days).toBe(0); // the pair with Cleo counts for itself

  // the picture: for the two of them, for nobody else
  const got = (await see('b', 'a')).send;
  expect(got).toMatchObject({ own: true, did: 'Walk', minutes: 10, seen: false });
  expect(await t.query(friends.picture, { key: 'b', id: got.id })).toBe(picture);
  expect(await t.query(friends.picture, { key: 'c', id: got.id })).toBeNull();
  await expect(send('a', ['b'], { picture: 'data:text/html;base64,AAAA' })).rejects.toThrow();

  // the next day of both: 2. Then two days nothing: it sleeps, and wakes up with 3
  go('2026-12-27T17:00:00Z');
  await send('a', ['b']);
  await send('b', ['a']);
  expect((await see('a', 'b')).days).toBe(2);
  go('2026-12-28T20:00:00Z'); // Dec 29 for Asha, but Ben still has his Dec 28
  expect((await see('a', 'b')).sleeps).toBe(false);
  go('2026-12-30T12:00:00Z');
  expect(await see('a', 'b')).toMatchObject({ sleeps: true, days: 2, send: null });
  await send('a', ['b']);
  await send('b', ['a']);
  expect(await see('a', 'b')).toMatchObject({ sleeps: false, days: 3 });

  // block: nothing comes through any more
  await t.mutation(friends.block, { key: 'b', phone: id.a });
  expect(await see('a', 'b')).toBeUndefined();
  expect(await send('a', ['b'])).toBe(0);
  await t.mutation(friends.remove, { key: 'a', phone: id.b }); // she cannot undo his block
  expect(await t.mutation(asks.ask, { key: 'a', name: 'Asha', minutes: 6, phone: id.b })).toMatchObject({ code: '' });

  // 24 hours later the pictures are deleted, not only hidden
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect(await t.run(async (ctx) => [(await ctx.db.query('pictures').take(9)).length, (await ctx.db.query('sends').take(9)).length])).toEqual([0, 0]);
});

test('two in a workout: breathe together, choose the next move for the other, high five', async () => {
  const { people: [asha, ben], t } = await meeting('Asha', 'Ben');
  for (const p of [asha, ben]) await p.pick('home');
  for (const p of [asha, ben]) await p.ready();
  const start: number = (await asha.view()).startsAt;
  vi.useFakeTimers({ now: start + 60_000, toFake: ['Date'] });
  const self = (v: { people: { me: boolean }[] }) => v.people.find((p) => p.me);

  await t.mutation(rooms.breathe, asha.me);
  await t.mutation(rooms.breathe, ben.me); // one at a time
  expect((await ben.view()).pauses).toMatchObject([{ mine: false }]);
  for (const at of [90_000, 120_000, 150_000]) {
    vi.setSystemTime(start + at);
    await t.mutation(rooms.breathe, asha.me);
  }
  expect((await ben.view()).pauses).toHaveLength(2); // twice for each, then it is enough

  await t.mutation(rooms.offer, { ...ben.me, block: 3, moves: ['Wall push-up', 'Knee push-up'] });
  await t.mutation(rooms.give, { ...asha.me, move: 'Push-up' }); // does not fit him today
  expect(self(await ben.view())).toMatchObject({ gift: null });
  await t.mutation(rooms.give, { ...asha.me, move: 'Knee push-up' });
  expect(self(await ben.view())).toMatchObject({ gift: { block: 3, move: 'Knee push-up' } });

  vi.setSystemTime(start + 380_000); // six minutes and two stops
  await t.mutation(rooms.five, asha.me);
  expect((await ben.view()).people.map((p: { five: boolean }) => p.five)).toEqual([true, false]);
});
test('a cheer: only from a friend, only while you move, and not all the time', async () => {
  vi.useFakeTimers({ now: new Date('2026-12-26T06:00:00Z'), toFake: ['Date'] });
  const t = server();
  const { friends } = anyApi;
  for (const [key, name] of [['a', 'Asha'], ['b', 'Ben']]) await t.mutation(phones.hello, { key, name });
  const [asha, ben] = await t.run(async (ctx) => (await ctx.db.query('phones').take(2)).map((p) => p._id as string));
  const mine = async (key: string) => (await t.query(asks.inbox, { key })).friends[0];
  await t.mutation(friends.cheer, { key: 'b', phone: asha, line: 1 });
  await t.mutation(friends.add, { key: 'a', name: 'Asha', phone: ben });
  await t.mutation(friends.moving, { key: 'a', activity: 'walk', seconds: 590 });
  expect(await mine('b')).toMatchObject({ state: 'asks', moving: null }); // not friends yet: he does not see it
  await t.mutation(friends.add, { key: 'b', name: 'Ben', phone: asha });
  expect((await mine('b')).moving).toMatchObject({ activity: 'walk' });
  await t.mutation(friends.cheer, { key: 'b', phone: asha, line: 1 });
  await t.mutation(friends.cheer, { key: 'b', phone: asha, line: 2 }); // too soon
  expect((await mine('a')).cheer).toMatchObject({ line: 1 });
  vi.setSystemTime(new Date('2026-12-26T06:00:20Z'));
  await t.mutation(friends.cheer, { key: 'b', phone: asha, line: 2 });
  expect((await mine('a')).cheer).toMatchObject({ line: 2 });
  await t.mutation(friends.moving, { key: 'a', activity: 'walk', seconds: 0 });
  expect((await mine('b')).moving).toBeNull();
});
