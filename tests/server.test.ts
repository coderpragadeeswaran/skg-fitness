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
/** Some phones that are known to the server. id.a = the public id of the phone with the key a. */
async function crowd(...names: string[]) {
  const t = server();
  const id: Record<string, string> = {};
  for (const name of names) await t.mutation(phones.hello, { key: name[0].toLowerCase(), name });
  await t.run(async (ctx) => (await ctx.db.query('phones').take(20)).forEach((p) => (id[p.key] = p._id)));
  const { friends } = anyApi;
  const sees = async (key: string, who: string) => (await t.query(asks.inbox, { key })).friends.find((f: { phone: string }) => f.phone === id[who]);
  const friend = async (a: string, b: string) => {
    await t.mutation(friends.add, { key: a, name: a, phone: id[b] });
    await t.mutation(friends.add, { key: b, name: b, phone: id[a] });
  };
  return { t, id, sees, friend };
}
const walking = { activity: 'walk', minutes: 10, t: 60, still: false, paused: false, done: false, move: 'Easy walk' };

test('live sharing: nobody sees a workout without permission, for each friend alone, and stopping cuts it at once', async () => {
  vi.useFakeTimers({ now: new Date('2026-12-26T06:00:00Z'), toFake: ['Date'] });
  const { t, id, sees, friend } = await crowd('Asha', 'Ben', 'Cleo', 'Dan');
  const { live, friends } = anyApi;
  const share = (who: string, on: boolean) => t.mutation(live.share, { key: 'a', phone: id[who], on });
  const say = (more = {}) => t.mutation(live.say, { key: 'a', now: { ...walking, ...more } });
  const kept = () => t.run(async (ctx) => (await ctx.db.query('phones').take(9)).find((p) => p.key === 'a')?.live);

  await share('b', true); // not friends: nothing happens
  await friend('a', 'b');
  await friend('a', 'c');
  await say();
  expect(await sees('b', 'a')).toMatchObject({ state: 'yes', live: null }); // friends, but nothing was shared
  expect(await kept()).toBeFalsy(); // it is not even written down

  await share('b', true);
  await say();
  expect((await sees('b', 'a')).live).toMatchObject({ activity: 'walk', minutes: 10, t: 60, move: 'Easy walk' });
  expect((await sees('c', 'a')).live).toBeNull(); // Cleo is a friend too, but was not ticked
  expect(JSON.stringify(await t.query(asks.inbox, { key: 'c' }))).not.toContain('Easy walk');
  expect(JSON.stringify([await t.query(asks.inbox, { key: 'd' }), await t.query(phones.find, { key: 'd', handle: 'asha' })])).not.toContain('Easy walk'); // Dan is nobody
  expect(await sees('b', 'a')).toMatchObject({ shows: false }); // Ben sees her, she does not see him
  expect((await sees('a', 'b')).live).toBeNull();
  await t.mutation(live.share, { key: 'b', phone: id.c, on: true }); // Ben cannot pass it on
  expect((await sees('c', 'a')).live).toBeNull();

  // in the middle of the workout
  await share('c', true);
  await share('b', false);
  expect((await sees('b', 'a')).live).toBeNull();
  expect((await sees('c', 'a')).live).not.toBeNull();
  await t.mutation(live.stop, { key: 'a' });
  expect((await sees('c', 'a')).live).toBeNull();
  expect(await kept()).toBeFalsy();

  // the end of a friendship is the end of it, and new friends begin with "off"
  await share('b', true);
  await say();
  await t.mutation(friends.remove, { key: 'a', phone: id.b });
  expect(await sees('b', 'a')).toBeUndefined();
  expect(await kept()).toBeFalsy();
  await friend('b', 'a');
  await say();
  expect((await sees('b', 'a')).live).toBeNull();

  // a phone that goes dark is not live for ever
  await share('b', true);
  await say();
  vi.setSystemTime(new Date('2026-12-26T06:12:00Z'));
  expect((await sees('b', 'a')).live).toBeNull();
});
test('a request from somebody shows no workout of the other one, unless they share', async () => {
  const { t, id, friend } = await crowd('Asha', 'Ben');
  await t.run(async (ctx) => ctx.db.patch(id.b as never, { last: { at: Date.now(), minutes: 10, activity: 'walk' } }));
  await t.mutation(asks.ask, { key: 'a', name: 'Asha', minutes: 6, phone: id.b });
  const mine = async () => (await t.query(asks.inbox, { key: 'a' })).asks[0];
  expect(await mine()).toMatchObject({ name: 'Ben', last: null });
  await friend('a', 'b');
  expect((await mine()).last).toBeNull();
  await t.mutation(anyApi.live.share, { key: 'b', phone: id.a, on: true });
  expect((await mine()).last).toMatchObject({ activity: 'walk' });
});
test('a username belongs to one phone', async () => {
  const { t } = await crowd('Asha', 'Ben');
  const claim = (key: string, handle: string) => t.mutation(phones.claim, { key, name: 'Praga', handle });
  const both = await Promise.all([claim('a', 'praga45'), claim('b', 'praga45')]); // at the same moment
  expect(both.filter(Boolean)).toHaveLength(1);
  const [owner, late] = both[0] ? ['a', 'b'] : ['b', 'a'];
  expect(await t.query(phones.free, { key: late, handles: ['praga45', 'praga2', 'x', 'Praga 9'] })).toEqual(['praga2']);
  expect(await t.query(phones.free, { key: owner, handles: ['praga45'] })).toEqual(['praga45']); // it is mine
  expect(await claim(late, 'Praga45')).toBe(false); // only the small form counts
  expect(await claim(late, 'praga2')).toBe(true);
  expect(await claim(owner, 'praga7')).toBe(true); // a new one, and the old one is free again
  expect(await claim(late, 'praga45')).toBe(true);
  expect(await claim('x', 'பிரகா7')).toBe(true); // any language, also as the first thing a phone does
});
test('finding people: the whole username, and who is here now only between adults', async () => {
  vi.useFakeTimers({ now: new Date('2026-12-26T06:00:00Z'), toFake: ['Date'] });
  const { t, id } = await crowd('Asha', 'Ben', 'Cleo');
  await t.mutation(phones.claim, { key: 'b', name: 'Ben', handle: 'ben12' });
  const find = (key: string, handle: string) => t.query(phones.find, { key, handle });
  expect(await find('a', 'Ben12 ')).toMatchObject({ phone: id.b, name: 'Ben', handle: 'ben12' });
  expect(await find('a', 'ben1')).toBeNull();
  expect(await find('b', 'ben12')).toBeNull(); // yourself
  expect(JSON.stringify(await find('a', 'ben12'))).not.toContain('"b"'); // never the secret

  const online = async (key: string) => (await t.query(phones.online, { key })).map((p: { name: string }) => p.name);
  const hello = (key: string, name: string, adult?: boolean, listed?: boolean) => t.mutation(phones.hello, { key, name, ...(adult === undefined ? {} : { adult, listed }) });
  await hello('a', 'Asha', true, true);
  await hello('b', 'Ben', true, false); // 18 or over, said for another reason
  expect([await online('a'), await online('b')]).toEqual([[], []]); // is not seen, and does not see
  await hello('b', 'Ben', false, true); // not 18, so the wish does not count
  expect(await online('a')).toEqual([]);
  await hello('b', 'Ben', true, true);
  expect([await online('a'), await online('b')]).toEqual([['Ben'], ['Asha']]);
  expect(await online('c')).toEqual([]);
  await hello('b', 'Ben', true, false); // the switch in Settings
  expect(await online('a')).toEqual([]); // at once
  expect(await find('a', 'ben12')).toMatchObject({ name: 'Ben' }); // by the whole username still
  await hello('b', 'Ben', true, true);
  await t.mutation(anyApi.friends.block, { key: 'b', phone: id.a });
  expect(await online('a')).toEqual([]);
  expect(await find('a', 'ben12')).toBeNull();
  await t.mutation(anyApi.friends.remove, { key: 'b', phone: id.a });
  vi.setSystemTime(new Date('2026-12-26T06:02:00Z'));
  await t.mutation(phones.hello, { key: 'a', name: 'Asha' });
  expect(await online('a')).toEqual([]); // Ben closed the app
});

test('a cheer: only from somebody you share with, only while you move, and not all the time', async () => {
  vi.useFakeTimers({ now: new Date('2026-12-26T06:00:00Z'), toFake: ['Date'] });
  const { t, id, sees, friend } = await crowd('Asha', 'Ben');
  const { live } = anyApi;
  const cheer = (line: number) => t.mutation(live.cheer, { key: 'b', phone: id.a, line });
  await friend('a', 'b');
  await t.mutation(live.say, { key: 'a', now: walking });
  await cheer(1);
  expect((await sees('a', 'b')).cheer).toBeNull(); // she does not share with him
  await t.mutation(live.share, { key: 'a', phone: id.b, on: true });
  await cheer(1);
  expect((await sees('a', 'b')).cheer).toBeNull(); // no workout
  await t.mutation(live.say, { key: 'a', now: walking });
  await cheer(1);
  await cheer(2); // too soon
  expect((await sees('a', 'b')).cheer).toMatchObject({ line: 1 });
  vi.setSystemTime(new Date('2026-12-26T06:00:20Z'));
  await cheer(2);
  expect((await sees('a', 'b')).cheer).toMatchObject({ line: 2 });
  await t.mutation(live.say, { key: 'a', now: null });
  expect((await sees('b', 'a')).live).toBeNull();
});
test('a practice friend cannot be invited to a group, added as a friend or asked: the server knows no such phone', async () => {
  const t = server();
  const me = { key: 'phone-asha', name: 'Asha' };
  const code: string = await t.mutation(groups.create, { ...me, title: 'Mornings' });
  for (const id of ['arun', 'practice', 'TRY-ARUN', 'phones-1a2b3c4d']) {
    await t.mutation(groups.invite, { key: me.key, code, phones: [id] });
    await t.mutation(anyApi.friends.add, { ...me, phone: id });
    await expect(t.mutation(asks.ask, { ...me, minutes: 6, phone: id })).rejects.toThrow('Nobody to ask');
  }
  expect((await t.query(groups.view, { key: me.key, code })).members).toHaveLength(1);
  expect((await t.query(asks.inbox, { key: me.key })).friends).toEqual([]);
});

test('"Forget everything": no table holds the key any more, and the others go on', async () => {
  const t = server();
  const [asha, ben, cleo] = ['secret-asha', 'secret-ben', 'secret-cleo'];
  const { friends, live, forget } = anyApi;
  const id: Record<string, string> = {};
  for (const [key, name] of [[asha, 'Asha'], [ben, 'Ben'], [cleo, 'Cleo']]) {
    await t.mutation(phones.hello, { key, name, adult: true, listed: true });
    id[key] = (await t.run((ctx) => ctx.db.query('phones').collect())).find((p) => p.key === key)!._id;
  }
  await t.mutation(phones.claim, { key: asha, name: 'Asha', handle: 'asha7' });
  // friends in both directions, a request, a picture each way, live sharing
  for (const [one, two] of [[asha, ben], [ben, asha], [cleo, asha]]) await t.mutation(friends.add, { key: one, name: 'x', phone: id[two] });
  await t.mutation(live.share, { key: asha, phone: id[ben], on: true });
  await t.mutation(live.say, { key: asha, now: walking });
  const send = (from: string, to: string) => t.mutation(friends.send, { key: from, name: 'x', phones: [id[to]], scene: '', picture: 'data:image/jpeg;base64,AAAA', did: 'A walk', minutes: 3, zone: 0 });
  await send(asha, ben);
  await send(ben, asha);
  // posts of her, more than one portion, and what she did on the posts of others
  await t.run(async (ctx) => {
    for (let i = 0; i < 95; i++) await ctx.db.insert('notes', { key: asha, who: 'Asha', text: `${i}`, scene: '', shown: true, answered: false, reports: [], cheers: [] });
  });
  const post: string = await t.mutation(wall.add, { key: ben, name: 'Ben', text: 'Rain, so we danced.', scene: '' });
  await t.mutation(wall.cheer, { key: asha, id: post });
  await t.mutation(wall.report, { key: asha, id: post });
  // a group that she leads, with an open room, and a room of two
  const group: string = await t.mutation(groups.create, { key: asha, name: 'Asha', title: 'Mornings' });
  await t.mutation(groups.join, { key: ben, name: 'Ben', code: group });
  const call: string = await t.mutation(groups.call, { key: asha, code: group, activity: 'walk', minutes: 6 });
  const { code } = await t.mutation(asks.ask, { key: asha, name: 'Asha', minutes: 3, phone: id[ben] });
  for (const room of [call, code]) for (const key of [asha, ben]) await t.mutation(rooms.join, { key, name: 'x', code: room });
  const round = async () => (await t.query(rooms.view, { key: ben, code })).round;
  for (const key of [asha, ben]) await t.mutation(rooms.choose, { key, code, pick: 'walk', round: await round() });
  for (const key of [asha, ben]) await t.mutation(rooms.ready, { key, code, round: await round() });

  let calls = 1;
  while (!(await t.mutation(forget.forget, { key: asha }))) calls++;
  expect(calls).toBeGreaterThan(2); // in portions
  const tables = Object.keys(schema.tables) as (keyof typeof schema.tables)[];
  for (const table of tables) expect(JSON.stringify(await t.run((ctx) => ctx.db.query(table).collect())), table).not.toMatch(/secret-asha|Asha|asha7/);

  // Ben: the friendship is gone, the group is his, his post stands, his rooms open
  const inbox = await t.query(asks.inbox, { key: ben });
  expect([inbox.friends, inbox.asks]).toEqual([[], []]);
  expect(await t.query(groups.view, { key: ben, code: group })).toMatchObject({ admin: true, members: [{ me: true }] });
  expect((await t.query(wall.feed, { key: ben, phones: [], lonely: null, all: null })).posts.map((p: { text: string }) => p.text)).toEqual(['Rain, so we danced.']);
  for (const room of [call, code]) expect((await t.query(rooms.view, { key: ben, code: room })).people).toMatchObject([{ me: true }]);
  // the username is free, and forgetting twice does nothing
  expect(await t.query(phones.free, { key: cleo, handles: ['asha7'] })).toEqual(['asha7']);
  expect(await t.mutation(forget.forget, { key: asha })).toBe(true);
});
test('names, usernames and posts: no link, no mail address, no phone number', async () => {
  const t = server();
  const nameOf = async (name: string) => (await t.mutation(phones.hello, { key: 'p', name }), (await t.run((ctx) => ctx.db.query('phones').first()))!.name);
  expect(await nameOf('Asha')).toBe('Asha');
  for (const bad of ['9876543210', 'me@x.com', 'www.x.in', 'x.link', '98765 43210']) expect(await nameOf(bad), bad).toBe('Someone');
  expect(await t.mutation(phones.claim, { key: 'p', name: 'P', handle: 'asha9876543210' })).toBe(false);
  for (const text of ['call 98765-43210', 'see insta.gg/me', 'mail a@b.c']) await expect(t.mutation(wall.add, { key: 'p', name: 'P', text, scene: '' }), text).rejects.toThrow();
  await t.mutation(wall.add, { key: 'p', name: 'P', text: '10 minutes, 3 times this week. Then tea.', scene: '' });
});

test('one countdown: the five seconds run to their end, on both phones', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: 1_800_000_000_000 });
  const { people: [asha, ben] } = await meeting('Asha', 'Ben');
  await asha.pick('walk');
  await ben.pick('walk');
  await asha.ready();
  const { countTo } = await ben.view();
  vi.setSystemTime(countTo - 3400); // on both screens stands a 4
  await ben.ready();
  expect([(await asha.view()).startsAt, (await ben.view()).startsAt]).toEqual([countTo, countTo]);
});
test('somebody stops: the other one sees it, says one of three things, and only the one who stopped gets it', async () => {
  const { t, code, people: [praga, sami, cleo] } = await meeting('Praga', 'Sami', 'Cleo');
  const mine = async (who: typeof praga) => (await who.view()).people.find((p: { me: boolean }) => p.me);
  for (const p of [praga, sami, cleo]) await p.pick('walk');
  for (const p of [praga, sami, cleo]) await p.ready();
  const id = (await mine(praga)).id;
  await t.mutation(rooms.say, { ...sami.me, to: id, line: 0 });
  expect((await mine(praga)).heard).toBeNull(); // nobody stopped
  await t.mutation(rooms.tell, { ...praga.me, resting: true });
  expect((await sami.view()).people.find((p: { id: string }) => p.id === id)).toMatchObject({ resting: true });
  await t.mutation(rooms.say, { ...sami.me, to: id, line: 9 }); // there is no such sentence
  await t.mutation(rooms.say, { code, key: 'phone-stranger', to: id, line: 0 }); // not in this workout
  expect((await mine(praga)).heard).toBeNull();
  await t.mutation(rooms.say, { ...sami.me, to: id, line: 1 });
  expect((await mine(praga)).heard).toMatchObject({ line: 1, name: 'Sami' });
  expect(JSON.stringify(await cleo.view())).not.toContain('"line":1');
  await t.mutation(rooms.tell, { ...praga.me, resting: false });
  expect((await mine(praga)).heard).toBeNull();
});
test('you know each other from the first second, also when one of you leaves before the end', async () => {
  const { t, code, people: [praga, sami] } = await meeting('Praga', 'Sami');
  const met = (who: typeof praga) => t.query(rooms.met, { key: who.me.key });
  await t.mutation(rooms.join, { code, key: 'phone-late', name: 'Late' });
  await t.mutation(rooms.leave, { code, key: 'phone-late' }); // only looked in
  for (const p of [praga, sami]) await p.pick('home');
  await praga.ready();
  expect(await met(praga)).toEqual([]);
  await sami.ready();
  await t.mutation(rooms.leave, sami.me);
  expect(await met(praga)).toMatchObject([{ name: 'Sami', room: code }]);
  expect(await met(sami)).toMatchObject([{ name: 'Praga' }]);
  expect(JSON.stringify(await met(sami))).not.toContain('phone-Praga');
  await t.mutation(anyApi.forget.forget, { key: praga.me.key });
  expect(await met(sami)).toEqual([]);
});
