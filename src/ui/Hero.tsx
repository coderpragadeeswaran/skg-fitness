import { useLayoutEffect, useRef } from 'react';
import { App } from '../stage';
import { useStore } from '../app/store';
import { trial } from '../app/trial';

/* A big photo at the top of a page, with the words behind the person. It fades into the page below. */
const BY_TIME = {
  morning: ['low-sun', 'morning', 'peak', 'city-lights'],
  day: ['corridor', 'blue-wall', 'city-lights', 'big-stride'],
  evening: ['roof', 'red-wall', 'corridor', 'teal-stairs'],
  night: ['evening-street', 'bricks', 'blue-wall', 'city-lights'],
};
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
    host.style.height = ctx.H + 'px';
    const s = App.sceneList.find((x: { id: string }) => x.id === scene);
    ctx.kit.picture(ctx, host, s, words, { W: ctx.W, H: ctx.H, box: { x: 0.052, y: 0.072, w: 0.9, h: 0.25 } });
    return () => {
      ctx.end();
      host.replaceChildren();
    };
  }, [scene, words, theme]);
  return <div className="hero" ref={box} />;
}
