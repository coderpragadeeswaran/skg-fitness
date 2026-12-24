import { useLayoutEffect, useRef } from 'react';
import { App } from '../stage';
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
export function sceneNow(): string {
  const asked = trial('scene');
  if (asked) return asked;
  const h = new Date().getHours();
  const part = h < 5 ? 'night' : h < 11 ? 'morning' : h < 16 ? 'day' : h < 20 ? 'evening' : 'night';
  const list = BY_TIME[part];
  return list[useStore.getState().visits % list.length];
}

export function Hero({ scene, words }: { scene: string; words: string }) {
  const box = useRef<HTMLDivElement>(null);
  const theme = useStore((s) => s.choices.theme);
  useLayoutEffect(() => {
    const host = box.current!;
    const ctx = App.makeCtx(host, 'hero');
    const high = Math.round(ctx.H * HEIGHT);
    host.style.height = high + 'px';
    const s = App.sceneList.find((x: { id: string }) => x.id === scene);
    ctx.kit.picture(ctx, host, s, words, { W: ctx.W, H: high, device: 'phone', zoom: 1, box: { x: 0.052, y: 0.12, w: 0.9, h: 0.33 } });
    return () => {
      ctx.end();
      host.replaceChildren();
    };
  }, [scene, words, theme]);
  return <div className="hero" ref={box} />;
}
