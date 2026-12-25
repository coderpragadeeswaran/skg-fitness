import { useState } from 'react';
import { doneToday, today, useStore } from '../app/store';
import { weekFrom, type Day } from '../app/week';
import { Big, Link } from './parts';

const nameOf = (day: Day) => new Date(day + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short' });

/** Today and the six days after it. A tap turns a day on or off, the same setting as the question about days. */
export function Week({ title }: { title: string }) {
  const { plan, log, tapDay, notToday } = useStore();
  const [last, setLast] = useState(false); // somebody tapped the only day that is left
  const now = today();
  const done = doneToday(log);
  return (
    <>
      <Big as="h2" text={title} width={220} height={34} />
      <div className="days">
        {weekFrom(now).map((day) => {
          const was = done && day === now;
          const on = plan.includes(day);
          return (
            <button key={day} type="button" className={was ? 'was' : ''} aria-pressed={on || was} disabled={was} onClick={() => setLast(!tapDay(day))}>
              <span className="d">{day === now ? 'Today' : nameOf(day)}</span>
              <span className="fine">{was ? '✓ done' : on ? 'yours' : 'free'}</span>
            </button>
          );
        })}
      </div>
      <div className="row">
        <span className="fine" aria-live="polite">{last ? 'This one stays. One easy day is enough.' : 'Bright days are yours. Tap to change.'}</span>
        {!done && plan[0] === now && <Link onPress={notToday}>Not today</Link>}
      </div>
    </>
  );
}
