/* The server functions, run against Convex's own test server (convex-test). */
import { convexTest } from 'convex-test';
import { anyApi } from 'convex/server';
import { expect, test } from 'vitest';
import schema from '../convex/schema';

// convex-test looks for this folder to know where the functions live
const modules = { ...import.meta.glob('../convex/*.ts'), '../convex/_generated/api.js': async () => ({}) };
const { rooms, wall } = anyApi;
const server = () => convexTest(schema, modules);

test('two friends meet in a room and get the same start', async () => {
  const t = server();
  const code = await t.mutation(rooms.create, { minutes: 6, name: 'Asha' });
  await t.mutation(rooms.join, { code, name: 'Asha', key: 'phone-a' });
  await t.mutation(rooms.join, { code: code.toLowerCase(), name: 'Ben', key: 'phone-b' });
  await t.mutation(rooms.begin, { code, key: 'phone-a' });
  const a = await t.query(rooms.view, { code, key: 'phone-a' });
  const b = await t.query(rooms.view, { code, key: 'phone-b' });
  expect(a.people.map((p: { name: string }) => p.name).sort()).toEqual(['Asha', 'Ben']);
  expect(a.startsAt).toBeGreaterThan(Date.now());
  expect(b.startsAt).toBe(a.startsAt);
  // nobody sees the secret of another phone
  expect(JSON.stringify(b)).not.toContain('phone-a');
});
test('a stranger cannot start a room', async () => {
  const t = server();
  const code = await t.mutation(rooms.create, { minutes: 3, name: 'Asha' });
  await t.mutation(rooms.begin, { code, key: 'somebody' });
  expect((await t.query(rooms.view, { code, key: 'somebody' })).startsAt).toBeNull();
});
test('a finished workout stays, so a friend can do it later beside it', async () => {
  const t = server();
  const code = await t.mutation(rooms.create, { minutes: 3, name: 'Asha' });
  await t.mutation(rooms.join, { code, name: 'Asha', key: 'phone-a' });
  await t.mutation(rooms.tell, { code, key: 'phone-a', done: true });
  await t.mutation(rooms.join, { code, name: 'Ben', key: 'phone-b' });
  expect((await t.query(rooms.view, { code, key: 'phone-b' })).runs[0].name).toBe('Asha');
});
test('wrong codes give nothing', async () => {
  expect(await server().query(rooms.view, { code: 'NOONE', key: 'x' })).toBeNull();
});

test('the wall: post, two reports hide it, only the writer takes it down', async () => {
  const t = server();
  await t.mutation(wall.add, { text: 'Did the stretch. Only the stretch.', name: 'Asha', key: 'a' });
  const [post] = await t.query(wall.list, { key: 'b' });
  expect(post).toMatchObject({ who: 'Asha', mine: false });
  await t.mutation(wall.takeDown, { id: post.id, key: 'b' });
  expect(await t.query(wall.list, { key: 'b' })).toHaveLength(1);
  await t.mutation(wall.report, { id: post.id, key: 'b' });
  await t.mutation(wall.report, { id: post.id, key: 'b' }); // the same person counts once
  expect(await t.query(wall.list, { key: 'c' })).toHaveLength(1);
  await t.mutation(wall.report, { id: post.id, key: 'c' });
  expect(await t.query(wall.list, { key: 'd' })).toHaveLength(0);
});
