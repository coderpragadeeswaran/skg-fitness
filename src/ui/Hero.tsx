import { useLayoutEffect, useRef } from 'react';
import { App } from '../stage';
import { useSize } from '../app/screen';
import { useStore } from '../app/store';
import { trial } from '../app/trial';

/* A big photo at the top of a page, with the words behind the person. It fades into the page below. */
const BY_TIME = {
  morning: ['liked64', 'liked50', 'liked43'],
  day: ['liked43', 'liked50', 'liked64'],
  evening: ['liked75', 'liked21', 'liked64', 'liked43'],
  night: ['liked37', 'liked75', 'liked21'],
};
const HEIGHT = 0.63; // of the screen
const GONE = 0.85; // of its height: there the photo is faded out (app.css)
const BAR = 60; // on a wide window the photo ends behind the bar
const PHONE_WORDS = { x: 0.052, y: 0.12, w: 0.9, h: 0.33 }; // parts of the photo
const WIDE_WORDS = { x: 0.032, y: 0.07, w: 0.62, h: 0.46 };
const isLandscape = (id: string) => {
  const p = App.photos[App.sceneList.find((s: { id: string }) => s.id === id).photo];
  return p.w > p.h;
};
export function sceneNow(): string {
  const asked = trial('scene');
  if (asked) return asked;
  const h = new Date().getHours();
  const part = h < 5 ? 'night' : h < 11 ? 'morning' : h < 16 ? 'day' : h < 20 ? 'evening' : 'night';
  const list = App.device === 'laptop' ? BY_TIME[part].filter(isLandscape) : BY_TIME[part];
  return list[useStore.getState().visits % list.length];
}

/** Where the ink of the last line ends, with the tail of a g or a y. */
function inkEnd(node: HTMLElement): number {
  const line = node.lastElementChild as HTMLElement;
  const look = getComputedStyle(node);
  const pen = document.createElement('canvas').getContext('2d')!;
  pen.font = `${look.fontWeight} ${look.fontSize} ${look.fontFamily}`;
  const m = pen.measureText(line.textContent!);
  const high = line.offsetHeight - parseFloat(getComputedStyle(line).paddingBottom); // src/css/cracks.css adds some below
  const base = line.offsetTop + (high + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
  return node.offsetTop + base + m.actualBoundingBoxDescent;
}

/** free = so many px above the bar belong to the page: the words end before them. The page below reads where they end from --words. high = how much of the screen the photo takes on a phone, line = how high the words may be in it (both 0 to 1), top = where they begin, in px, crop = another piece of the photo (pos = the point in the middle), wide = how much of a wide window the words may take, when something stands next to them */
export function Hero({ scene, words, high: part = HEIGHT, line, top, crop, wide: room = WIDE_WORDS.w, free }: { scene: string; words: string; high?: number; line?: number; top?: number; crop?: { zoom: number; pos: [number, number] }; wide?: number; free?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const theme = useStore((s) => s.choices.theme);
  const size = useSize((s) => s.size);
  useLayoutEffect(() => {
    const wide = App.device === 'laptop';
    const host = box.current!;
    const ctx = App.makeCtx(host, 'hero');
    const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h'));
    const left = free ? ctx.H - bar - free : ctx.H; // where the page below begins
    const high = wide ? ctx.H - BAR : Math.round(free ? (Math.max(left, ctx.H * 0.3) + 16) / GONE : ctx.H * part);
    host.style.height = high + 'px';
    const s = App.sceneList.find((x: { id: string }) => x.id === scene);
    const place = wide ? { ...WIDE_WORDS, w: room } : PHONE_WORDS;
    const y = top ? top / high : place.y;
    const most = free ? Math.max(0.2, left / high - y) : 1;
    const pic = ctx.kit.picture(ctx, host, s, words, { W: ctx.W, H: high, device: App.device, zoom: 1, ...crop, box: { ...place, y, h: Math.min(most, line ?? place.h) } });
    host.classList.toggle('light', pic.tone !== 'dark'); // light words may have a line in lime
    const tell = () => host.parentElement!.style.setProperty('--words', Math.ceil(inkEnd(pic.big)) + 'px');
    tell();
    const off = App.listen('fonts', tell);
    return () => {
      off();
      ctx.end();
      host.replaceChildren();
    };
  }, [scene, words, part, line, top, crop, room, free, theme, size]);
  return <div className="hero" ref={box} />;
}
