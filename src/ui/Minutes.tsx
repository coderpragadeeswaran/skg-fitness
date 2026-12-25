/* How long: 3 to 30 minutes, one by one. The small arrows above and below it, a swipe over the number, the mouse wheel or the arrow keys.
   3, 6 and 10 stay as quick picks. */
import { useEffect, useRef, useState } from 'react';
import { LEAST, MOST } from '../../convex/meeting';
import { App } from '../stage';
import type { Minutes } from '../workout/plan';

const QUICK: Minutes[] = [3, 6, 10];
const STEP = 16; // px of a swipe for one minute
const WHEEL = 40; // the same for a mouse wheel
const right = (m: number) => Math.max(LEAST, Math.min(MOST, Math.round(m)));

/** The number under the finger moves at once. `wait` = how long it stands still before the others hear of it (a room on the server). */
function useMinutes(now: Minutes, onPick?: (m: Minutes) => void, wait = 0) {
  const [shown, show] = useState(now);
  const up = useRef(true); // which way the number rolls
  const timer = useRef(0);
  const last = useRef(shown);
  last.current = shown;
  useEffect(() => {
    if (!timer.current) show(now); // somebody else changed it
  }, [now]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const to = (m: number) => {
    const next = right(m);
    if (!onPick || next === last.current) return;
    up.current = next > last.current;
    last.current = next;
    show(next);
    clearTimeout(timer.current);
    if (!wait) return onPick(next);
    timer.current = window.setTimeout(() => {
      timer.current = 0;
      onPick(next);
    }, wait);
  };
  return { shown, to, last, up };
}

interface Props {
  now: Minutes;
  onPick?: (m: Minutes) => void;
}
/** The number itself. Its place is always two digits wide, so nothing beside it jumps. */
function Dial({ at, still }: { at: ReturnType<typeof useMinutes>; still: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const { shown, to, last, up } = at;
  const go = useRef(to);
  go.current = to;
  useEffect(() => {
    const el = box.current!;
    if (still) return;
    let rolled = 0;
    const wheel = (e: WheelEvent) => {
      e.preventDefault(); // the page stands still while the number turns
      rolled += e.deltaY;
      if (Math.abs(rolled) < WHEEL) return;
      go.current(last.current - Math.sign(rolled));
      rolled = 0;
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [still]);
  const down = (e: React.PointerEvent) => {
    const el = box.current!;
    const from = last.current;
    const x = e.clientX;
    el.setPointerCapture(e.pointerId);
    el.onpointermove = (m) => go.current(from + (m.clientX - x) / STEP);
    el.onpointerup = el.onpointercancel = () => (el.onpointermove = null);
  };
  const key = (e: React.KeyboardEvent) => {
    const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5, Home: -MOST, End: MOST }[e.key];
    if (!by) return;
    e.preventDefault();
    to(shown + by);
  };
  return (
    <div ref={box} className="dial" role="slider" tabIndex={still ? -1 : 0} aria-label="Minutes" aria-valuemin={LEAST} aria-valuemax={MOST} aria-valuenow={shown} aria-valuetext={`${shown} minutes`} aria-disabled={still} onPointerDown={still ? undefined : down} onKeyDown={still ? undefined : key}>
      <span key={shown} className={'d roll' + (up.current ? ' up' : '')} data-carry="time" dangerouslySetInnerHTML={{ __html: App.digits(shown) }} />
    </div>
  );
}
function Arrow({ at, side }: { at: ReturnType<typeof useMinutes>; side: -1 | 1 }) {
  return (
    <button type="button" className="step" aria-label={side < 0 ? 'One minute less' : 'One minute more'} disabled={at.shown === (side < 0 ? LEAST : MOST)} onClick={() => at.to(at.shown + side)}>
      <svg viewBox="0 0 24 12" width="24" height="12" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={side < 0 ? 'M4 2.500 12 9.500 20 2.500' : 'M4 9.500 12 2.500 20 9.500'} />
      </svg>
    </button>
  );
}
/** The number with its two arrows. */
const Turn = ({ at, still = false }: { at: ReturnType<typeof useMinutes>; still?: boolean }) => (
  <div className="turn">
    {!still && <Arrow at={at} side={1} />}
    <Dial at={at} still={still} />
    {!still && <Arrow at={at} side={-1} />}
  </div>
);
function Quick({ at }: { at: ReturnType<typeof useMinutes> }) {
  return (
    <span className="quick">
      {QUICK.map((m) => (
        <button key={m} type="button" aria-pressed={m === at.shown} aria-label={`${m} minutes`} onClick={() => at.to(m)}>
          {m}
        </button>
      ))}
    </span>
  );
}

/** The big one on Today. */
export function BigMinutes({ now, onPick }: Props) {
  const at = useMinutes(now, onPick);
  return (
    <div className="time">
      <Turn at={at} />
      <span className="unit">
        <span className="fine">minutes, you pick</span>
        <Quick at={at} />
      </span>
    </div>
  );
}
/** The small one, for a room and a group. Without onPick it only says how long. */
export function Length({ now, onPick }: Props) {
  const at = useMinutes(now, onPick, 350);
  return (
    <div className="length">
      <Turn at={at} still={!onPick} />
      <span>min</span>
      {onPick && <Quick at={at} />}
    </div>
  );
}
