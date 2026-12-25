import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/* Every photo may only stand on the pages of the list in src/stage/photoPlan.js. This reads the code like a text and looks for their names. */
const read = (file: string) => readFileSync(file, 'utf8');
const planText = read('src/stage/photoPlan.js');
const names = Object.fromEntries([...planText.matchAll(/(A\d+): '(\w+)'/g)].map((m) => [m[1], m[2]]));
const plan = Object.fromEntries(
  [...planText.matchAll(/(\w+): photos\('([^']+)'\)/g)].map((m) => [m[1], m[2].split(', ').map((n) => names[n] ?? 'liked' + n.padStart(2, '0'))]),
);
const known = new Set(Object.values(plan).flat());
const sceneToPhoto = Object.fromEntries([...read('src/stage/sceneList.js').matchAll(/id: ?'([\w-]+)'[^\n]*?photo: ?'(\w+)'/g)].map((m) => [m[1], m[2]]));

const folder = (dir: string) => readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => `${dir}/${f}`);
const PAGES: [string, string[]][] = [
  ['landing', [...folder('src/pieces/landing'), 'src/pages/Hello.tsx']], // the questions come right after it
  ['loading', folder('src/pieces/load')],
  ['exercise', folder('src/pieces/move')],
  ['greats', folder('src/pieces/greats')],
  ['finish', folder('src/pieces/finish')],
  ['wall', folder('src/pieces/wall')],
  ['home', ['src/ui/Hero.tsx', ...folder('src/pieces/click')]],
  ['friends', ['src/app/people.ts', 'src/pages/People.tsx']],
];

describe('photos', () => {
  it.each(PAGES)('%s only uses its own photos', (page, files) => {
    for (const file of files) {
      const words = [...read(file).replace(/App\.add.*/g, '').matchAll(/['"]([\w-]+)['"]|^\s*([\w]+): /gm)].map((m) => m[1] ?? m[2]);
      const used = words.map((w) => (known.has(w) ? w : sceneToPhoto[w])).filter(Boolean);
      expect(used.filter((photo) => !plan[page].includes(photo)), file).toEqual([]);
    }
  });
  it('has a file for every photo and no file without a page', () => {
    const files = new Set(readdirSync('public/photos').map((f) => f.replace(/(_cutp?|_bg|_s)?\.webp$/, '')));
    expect([...files].filter((f) => !known.has(f))).toEqual([]);
    expect([...known].filter((f) => !files.has(f))).toEqual([]);
  });
});
