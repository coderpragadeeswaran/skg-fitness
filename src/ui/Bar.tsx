import { useRef } from 'react';
import { startAlone } from '../app/companion';
import { go, useNav, ALONE, type PageName } from '../app/nav';

const PLACES: { page: PageName; name: string; icon: string }[] = [
  { page: 'today', name: 'Today', icon: 'M3.5 11 12 4l8.5 7v8.5h-6v-5h-5v5h-6z' },
  { page: 'people', name: 'People', icon: 'M9 11a3.4 3.4 0 1 0 0-6.8A3.4 3.4 0 0 0 9 11zm-6.5 8.5c0-3.6 2.7-5.8 6.5-5.8s6.5 2.2 6.5 5.8M16 4.6a3.2 3.2 0 0 1 0 6.1M18.300 14.400c2 .8 3.200 2.600 3.200 5.100' },
  { page: 'wall', name: 'Wall', icon: 'M4 5h16v11h-8.500L7 20v-4H4z' },
  { page: 'you', name: 'You', icon: 'M5 20v-7M12 20V4M19 20v-10' },
];

/** Where you are is the big word. The round button starts a workout from everywhere. */
export function Bar() {
  const page = useNav((s) => s.page);
  const last = useRef<PageName>('today'); // while the bar slides away it keeps its look
  if (!ALONE.includes(page)) last.current = page === 'settings' ? 'you' : page;
  const here = last.current;
  return (
    <nav id="bar" className={ALONE.includes(page) ? 'away' : ''} aria-label="Pages">
      <div className="bar">
        <div className="pill">
          {PLACES.map((p) => (
            <button key={p.page} type="button" className={'to' + (here === p.page ? ' here' : '')} aria-current={here === p.page ? 'page' : undefined} aria-label={p.name} onClick={() => go(p.page)}>
              <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={p.icon} />
              </svg>
              <span key={here} className={'w' + (here === p.page ? ' d' : '')}>
                {p.name}
              </span>
            </button>
          ))}
        </div>
        {here !== 'today' && (
          <button type="button" className="go-now" data-main onClick={(e) => startAlone(e.currentTarget)}>
            Go
          </button>
        )}
      </div>
    </nav>
  );
}
