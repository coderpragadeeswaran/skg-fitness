/* A small arrow above the bar as long as there is more below. Every look has its own one. A tap goes on by almost one screen. */
import { useEffect, useRef, useState } from 'react';
import { App } from '../stage';
import { useNav, ALONE, type PageName } from '../app/nav';
import { useStore } from '../app/store';

/** Drawn on 40 x 24. `line` = a line that thick, otherwise a filled shape. */
const ARROWS: Record<string, { path: string; line?: number }> = {
  cinema: { path: 'M7 5 20 18 33 5', line: 2.6 },
  lamp: { path: 'M3 3c5 5 11 7 17 7s12-2 17-7c-2 10-8 19-17 19S5 13 3 3z' },
  backpage: { path: 'M3 1h34v7h-6v7h-6v7H15v-7H9V8H3z' },
  lane: { path: 'M15.500 0 25 .6 25.600 10.200 37 9.600 20.400 24 3 10l11.700.4z' },
  sheet: { path: 'M4 5c7 1.500 11 6 16 14 5-8 9-12.500 16-14', line: 2.4 },
  court: { path: 'M4 2a22 22 0 0 0 16 21A22 22 0 0 0 36 2z' },
  stencil: { path: 'M3 3h11l4.500 6.500V22zM37 3H26l-4.500 6.500V22z' },
  truck: { path: 'M20 24c-3-4-9-5-12-9C5 12 4 7 4 2c4 3 8 3 10 0 1 3 3 5 6 5s5-2 6-5c2 3 6 3 10 0 0 5-1 10-4 13-3 4-9 5-12 9z' },
  night: { path: 'M6 3l14 8 14-8M11 13l9 6 9-6', line: 2.4 },
  lime: { path: 'M6 6 20 17 34 6', line: 2.2 },
  skg: { path: 'M11 8l9 9 9-9', line: 2.4 },
};
const FILLED: PageName[] = ['landing', 'hello', 'workout', 'live', 'done']; // one screen each, nothing below
const LEFT = 40; // px that do not count: the empty end of a page

export function More() {
  const { page, n } = useNav();
  const theme = useStore((s) => s.choices.theme);
  const [below, setBelow] = useState(false);
  const box = useRef<HTMLElement | undefined>(undefined); // what scrolls: the page, or the column in it

  useEffect(() => {
    setBelow(false);
    if (FILLED.includes(page)) return;
    const root = document.querySelector<HTMLElement>(`#stage > [data-n="${n}"]`)!;
    const look = () => {
      box.current = [root, ...root.querySelectorAll<HTMLElement>('.one')].find((el) => el.scrollHeight - el.clientHeight > LEFT);
      const b = box.current;
      setBelow(!!b && b.scrollHeight - b.clientHeight - b.scrollTop > LEFT);
    };
    // the page grows and shrinks: pictures come, friends come, a list opens
    const sizes = new ResizeObserver(look);
    const watch = () => {
      for (const el of root.querySelectorAll(':scope > *, .one > *')) sizes.observe(el);
      look();
    };
    const more = new MutationObserver(watch);
    more.observe(root, { childList: true, subtree: true });
    sizes.observe(root);
    root.addEventListener('scroll', look, { capture: true, passive: true });
    watch();
    return () => {
      sizes.disconnect();
      more.disconnect();
      root.removeEventListener('scroll', look, { capture: true });
    };
  }, [n]);

  const on = () => {
    const b = box.current;
    if (!b) return;
    const covered = ALONE.includes(page) ? 60 : 150; // the bar and the arrow
    b.scrollBy({ top: b.clientHeight - covered, behavior: App.reduced ? 'auto' : 'smooth' });
  };
  const { path, line } = ARROWS[theme] ?? ARROWS.cinema;
  return (
    <div className={'more-below' + (below ? ' on' : '') + (ALONE.includes(page) ? ' low' : '')}>
      <button type="button" aria-label="More below" onClick={on}>
        <svg viewBox="0 0 40 24" width="40" height="24" aria-hidden="true" fill={line ? 'none' : 'currentColor'} stroke={line ? 'currentColor' : 'none'} strokeWidth={line} strokeLinecap="round" strokeLinejoin="round">
          <path d={path} />
        </svg>
      </button>
    </div>
  );
}
