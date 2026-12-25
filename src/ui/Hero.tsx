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

/** high = how much of the screen the photo takes on a phone, line = how high the words may be in it (both 0 to 1), top = where they begin, in px, crop = another piece of the photo (pos = the point in the middle), wide = how much of a wide window the words may take, when something stands next to them */
export function Hero({ scene, words, high: part = HEIGHT, line, top, crop, wide: room = WIDE_WORDS.w }: { scene: string; words: string; high?: number; line?: number; top?: number; crop?: { zoom: number; pos: [number, number] }; wide?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const theme = useStore((s) => s.choices.theme);
  const size = useSize((s) => s.size);
  useLayoutEffect(() => {
    const wide = App.device === 'laptop';
    const host = box.current!;
    const ctx = App.makeCtx(host, 'hero');
    const high = wide ? ctx.H - BAR : Math.round(ctx.H * part);
    host.style.height = high + 'px';
    const s = App.sceneList.find((x: { id: string }) => x.id === scene);
    const place = wide ? { ...WIDE_WORDS, w: room } : PHONE_WORDS;
    ctx.kit.picture(ctx, host, s, words, { W: ctx.W, H: high, device: App.device, zoom: 1, ...crop, box: { ...place, y: top ? top / high : place.y, h: line ?? place.h } });
    return () => {
      ctx.end();
      host.replaceChildren();
    };
  }, [scene, words, part, line, top, crop, room, theme, size]);
  return <div className="hero" ref={box} />;
}
