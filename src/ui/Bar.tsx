import { useLayoutEffect, useRef } from 'react';
import { App } from '../stage';
import { startAlone } from '../app/companion';
import { onLaptop, showIn, useSize } from '../app/screen';
import { useStore } from '../app/store';
import { go, useNav, ALONE, type PageName } from '../app/nav';

const PLACES: { page: PageName; name: string; icon: string }[] = [
  { page: 'today', name: 'Today', icon: 'M3.5 11 12 4l8.5 7v8.5h-6v-5h-5v5h-6z' },
  { page: 'people', name: 'People', icon: 'M9 11a3.4 3.4 0 1 0 0-6.8A3.4 3.4 0 0 0 9 11zm-6.5 8.5c0-3.6 2.7-5.8 6.5-5.8s6.5 2.2 6.5 5.8M16 4.6a3.2 3.2 0 0 1 0 6.1M18.300 14.400c2 .8 3.200 2.600 3.200 5.100' },
  { page: 'wall', name: 'Wall', icon: 'M4 5h16v11h-8.500L7 20v-4H4z' },
  { page: 'you', name: 'You', icon: 'M5 20v-7M12 20V4M19 20v-10' },
];

const MOVE = { duration: 460, easing: 'cubic-bezier(.3,.7,.2,1)' };
const parts = (pill: HTMLElement) => [...pill.querySelectorAll<Element>('.to > *')];

/** Icon and word. They stand here twice, in the same places: once on the bar, and once in the colours of the pill. */
const Place = ({ icon, name, here }: { icon: string; name: string; here: boolean }) => (
  <>
    <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={icon} />
    </svg>
    <span className={'w' + (here ? ' d' : '')}>{name}</span>
  </>
);

/** Where you are is the big word. A pill slides behind it from the old place to the new one: its front edge runs ahead, its back edge follows.
    The pill is a window (clip-path) on the second set of words, so a word changes its colour exactly where the pill passes.
    The round button starts a workout from everywhere. */
export function Bar() {
  const page = useNav((s) => s.page);
  const theme = useStore((s) => s.choices.theme);
  const size = useSize((s) => s.size);
  const last = useRef<PageName>('today'); // while the bar slides away it keeps its look
  if (!ALONE.includes(page)) last.current = page === 'settings' ? 'you' : page;
  const here = PLACES.findIndex((p) => p.page === last.current);

  const pill = useRef<HTMLDivElement>(null);
  const was = useRef(-1);
  const before = useRef<DOMRect[]>([]);
  // where everything stands at this moment, also in the middle of a move, before React puts it into the new places
  if (pill.current && was.current !== here) before.current = parts(pill.current).map((el) => el.getBoundingClientRect());

  useLayoutEffect(() => {
    const box = pill.current!;
    const edges = (slides: boolean) => {
      const to = box.children[here] as HTMLElement;
      box.classList.toggle('slides', slides);
      box.style.setProperty('--l', to.offsetLeft + 'px');
      box.style.setProperty('--r', box.clientWidth - to.offsetLeft - to.offsetWidth + 'px');
    };
    const moved = was.current >= 0 && was.current !== here && !App.reduced;
    if (moved) {
      box.dataset.way = here > was.current ? 'fwd' : 'back';
      parts(box).forEach((el, i) => {
        el.getAnimations().forEach((a) => a.cancel());
        const from = before.current[i];
        const to = el.getBoundingClientRect();
        if (!to.width) return;
        if (!from?.width) return el.animate({ opacity: [0, 1] }, { ...MOVE, delay: 90, fill: 'backwards' });
        el.animate({ transform: [`translate(${from.left - to.left}px, ${from.bottom - to.bottom}px) scale(${from.width / to.width})`, 'none'] }, MOVE);
      });
    }
    edges(moved);
    was.current = here;
    return App.listen('fonts', () => edges(false));
  }, [here, theme, size]);

  return (
    <nav id="bar" className={ALONE.includes(page) ? 'away' : ''} aria-label="Pages">
      <div className="bar">
        <div className="pill" ref={pill}>
          {PLACES.map((p, i) => (
            <button key={p.page} type="button" className={'to' + (i === here ? ' here' : '')} aria-current={i === here ? 'page' : undefined} aria-label={p.name} onClick={() => go(p.page)}>
              <Place {...p} here={i === here} />
            </button>
          ))}
          <div className="slide" aria-hidden="true">
            {PLACES.map((p, i) => (
              <span key={p.page} className={'to' + (i === here ? ' here' : '')}>
                <Place {...p} here={i === here} />
              </span>
            ))}
          </div>
        </div>
        {App.device === 'laptop' && onLaptop() && (
          <button type="button" className="lnk phone-view" onClick={() => showIn('phone')}>
            Phone view
          </button>
        )}
        {PLACES[here].page !== 'today' && (
          <button type="button" className="go-now" data-main onClick={(e) => startAlone(e.currentTarget)}>
            Start
          </button>
        )}
      </div>
    </nav>
  );
}
