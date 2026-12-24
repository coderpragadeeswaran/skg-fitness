import { useLayoutEffect, useRef } from 'react';
import { App } from '../stage';
import { useSize } from '../app/screen';
import { useStore } from '../app/store';
import { trial } from '../app/trial';

/* A big photo at the top of a page, with the words behind the person. It fades into the page below. */
const BY_TIME = {
  morning: ['liked52', 'liked32', 'liked02', 'liked58', 'low-sun'],
  day: ['liked42', 'liked52', 'liked35', 'corridor', 'liked50'],
  evening: ['liked12', 'liked21', 'liked11', 'liked10', 'liked20', 'liked05'],
  night: ['liked22', 'liked37', 'liked20', 'evening-street', 'city-lights'],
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

export function Hero({ scene, words }: { scene: string; words: string }) {
  const box = useRef<HTMLDivElement>(null);
  const theme = useStore((s) => s.choices.theme);
  const size = useSize((s) => s.size);
  useLayoutEffect(() => {
    const wide = App.device === 'laptop';
    const host = box.current!;
    const ctx = App.makeCtx(host, 'hero');
    const high = wide ? ctx.H - BAR : Math.round(ctx.H * HEIGHT);
    host.style.height = high + 'px';
    const s = App.sceneList.find((x: { id: string }) => x.id === scene);
    ctx.kit.picture(ctx, host, s, words, { W: ctx.W, H: high, device: App.device, zoom: 1, box: wide ? WIDE_WORDS : PHONE_WORDS });
    return () => {
      ctx.end();
      host.replaceChildren();
    };
  }, [scene, words, theme, size]);
  return <div className="hero" ref={box} />;
}
