import { beforeEach, expect, it, vi } from 'vitest';

/* What a phone remembers from an older visit, and what it is asked then. The real store and the real pages, only the browser around them is played. */
let saved: Record<string, string>;
async function open(state: object | null, hash = '', version = 1) {
  saved = state ? { even: JSON.stringify({ version, state }) } : {};
  const storage = { getItem: (k: string) => saved[k] ?? null, setItem: (k: string, v: string) => void (saved[k] = v), removeItem: (k: string) => void delete saved[k] };
  const page = Object.assign(new EventTarget(), { localStorage: storage, location: { hash, search: '' } });
  vi.stubGlobal('window', page);
  vi.stubGlobal('localStorage', storage);
  vi.stubGlobal('location', page.location);
  vi.stubGlobal('history', { replaceState: () => {}, pushState: () => {} });
  const { useStore } = await import('../src/app/store');
  const nav = await import('../src/app/nav');
  return { store: () => useStore.getState(), at: () => nav.useNav.getState(), ...nav };
}
beforeEach(() => void vi.resetModules());

const log = [{ at: 1, day: '2026-12-24', minutes: 10, what: 'A walk', levels: {} }];
const friends = [{ id: 'maya', name: 'Maya', room: '', at: 1 }];
const about = { level: 'mid', most: 'walk', time: '6', start: 'knees' };

it('a new phone opens on the questions, and no other page comes before them', async () => {
  const app = await open(null);
  expect([app.store().setup, app.at().page]).toEqual(['new', 'hello']);
  for (const page of ['landing', 'workout', 'today'] as const) {
    app.go(page);
    expect(app.at().page).toBe('hello');
  }
});
it.each([
  ['before there were questions', { visits: 4, log, friends }],
  ['with only the username open', { visits: 4, setup: 'name', log, friends }],
  ['with a username and "done", but no answers', { visits: 4, setup: 'done', handle: 'praga45', log, friends }],
  ['with half of the answers', { visits: 4, setup: 'done', handle: 'praga45', about: { level: 'mid', most: 'walk' }, log, friends }],
])('a phone from an older visit, %s, is asked the five and keeps its days and friends', async (_, old) => {
  const app = await open({ name: 'Praga', ...old }, '#/people');
  expect([app.store().setup, app.at().page]).toEqual(['new', 'hello']);
  expect([app.store().name, app.store().handle, app.store().log, app.store().friends]).toEqual(['Praga', 'handle' in old ? old.handle : '', log, friends]);
});
it('an invite waits behind the questions, also on a phone that knew the app', async () => {
  const app = await open({ visits: 4, name: 'Praga', log }, '#/room/K7PQM');
  expect([app.at().page, app.invited()]).toEqual(['hello', true]);
  app.store().set({ setup: 'done' });
  app.goOn();
  expect([app.at().page, app.at().arg]).toEqual(['room', 'K7PQM']);
});
it('who answered is not asked again, and only a missing username is asked alone', async () => {
  expect((await open({ setup: 'done', handle: 'praga45', about }, '#/people')).at().page).toBe('people');
  vi.resetModules();
  expect((await open({ setup: 'done', handle: 'praga45', about })).at().page).toBe('landing'); // with Go, from the second visit on
  vi.resetModules();
  expect((await open({ setup: 'done', wish: 'praga45', about })).store().setup).toBe('done');
  vi.resetModules();
  expect((await open({ setup: 'done', about })).store().setup).toBe('name');
});
it('a phone that saved a loading picture that is gone gets "Wipe it", the others keep theirs', async () => {
  const saved = async (load?: string) => (vi.resetModules(), (await open({ visits: 4, choices: { theme: 'skg', ...(load && { load }) } })).store().choices);
  for (const gone of ['each', 'steps', 'horizon', undefined]) expect(await saved(gone)).toMatchObject({ load: 'fog', theme: 'lime', greats: 'each' });
  for (const kept of ['fog', 'laces', 'clock']) expect((await saved(kept)).load).toBe(kept);
});
it('a first visit opens in the look of the guide, and a look that somebody chose stays', async () => {
  const look = async (theme?: string, version?: number) => (vi.resetModules(), (await open(theme ? { visits: 4, choices: { theme } } : null, '', version)).store().choices.theme);
  expect(await look()).toBe('skg');
  expect(await look('cinema')).toBe('skg'); // the old start look, not a choice
  expect(await look('skg')).toBe('lime'); // there was only one black and lime before
  expect([await look('truck'), await look('cinema', 2), await look('skg', 2), await look('lime', 2)]).toEqual(['truck', 'cinema', 'skg', 'lime']);
});
