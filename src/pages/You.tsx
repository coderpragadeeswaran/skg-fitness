import { useLayoutEffect, useRef } from 'react';
import { App } from '../stage';
import { chosen } from '../app/activity';
import { startAlone } from '../app/companion';
import { go } from '../app/nav';
import { answerOf, more, must } from '../app/questions';
import { useStore, weekMinutes, type Done } from '../app/store';
import { FAMILIES, type Family } from '../workout/moves';
import { Big, Link, MainButton, NameField } from '../ui/parts';
import { Week } from '../ui/Week';

/** What you can do now that you could not do at the start: the first and the newest version of one family of moves. */
function change(log: Done[]): { then: string; now: string } | null {
  for (const family of ['push', 'legs', 'core', 'step'] as Family[]) {
    const seen = log.map((d) => d.levels[family]).filter((n) => n !== undefined);
    if (seen.length > 1 && seen[seen.length - 1] > seen[0]) return { then: FAMILIES[family][seen[0]].name, now: FAMILIES[family][seen[seen.length - 1]].name };
  }
  return null;
}

const MANY = 4; // workouts. More than that need the whole width of a laptop window
let left = 0; // how far down the page was when a question was opened
/** Opens one question. After the answer the page stands where it was. */
const ask = (id: string) => (from: React.MouseEvent) => {
  left = from.currentTarget.closest('.pg')!.scrollTop;
  go('hello', id);
};
/** One line of "About you": the question, the answer, and a tap changes it. */
const Row = ({ id, text, value, skipped }: { id: string; text: string; value: string; skipped?: boolean }) => (
  <li>
    <button type="button" onClick={ask(id)}>
      <span className="fine">{text}</span>
      <b>
        {value}
        {skipped && <span className="fine">Tap to answer</span>}
      </b>
      <svg viewBox="0 0 8 14" width="8" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M1.500 1.500 6.500 7 1.500 12.500" />
      </svg>
    </button>
  </li>
);

/** Only for you. No points, no ranking, nothing to lose. */
export function You() {
  const { log, name, handle, wish, about, activity, minutes } = useStore();
  const top = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    top.current!.closest('.pg')!.scrollTop = left;
    left = 0;
  }, []);
  const week = weekMinutes(log);
  const grown = change(log);
  return (
    <>
      <header className="head" ref={top}>
        <div className="row">
          <Big text={name || 'You'} width={230} height={64} />
          <Link onPress={() => go('settings')}>Settings</Link>
        </div>
      </header>
      <section className="pad part" style={{ marginTop: 14 }}>
        {week > 0 ? (
          <div className="sum">
            <span className="d" dangerouslySetInnerHTML={{ __html: App.digits(week) }} />
            <p>
              minutes
              <br />
              in seven days
            </p>
          </div>
        ) : (
          <Big as="h2" text={log.length ? 'New week' : 'Day one'} height={110} /> // never a big zero
        )}
      </section>
      <div className="all">
        {grown && (
          <section className="pad part card then whole">
            <div>
              <p className="fine">When you came</p>
              <p className="d">{grown.then}</p>
            </div>
            <div>
              <p className="fine">Now</p>
              <p className="d">{grown.now}</p>
            </div>
          </section>
        )}
        <section className={'pad part card' + (log.length > MANY ? ' whole' : '')}>
          <Week title="What’s next" />
        </section>
        <section className={'pad part card' + (log.length > MANY ? ' whole' : '')}>
          <Big as="h2" text="What you did" width={230} height={34} />
          {log.length ? (
            <ul className="past">
              {[...log]
                .reverse()
                .slice(0, 12)
                .map((d) => (
                  <li key={d.at}>
                    <span>
                      <b>{new Date(d.at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</b>
                      <br />
                      <span className="fine">
                        {d.what}
                        {d.with ? `, with ${d.with}` : ''}
                      </span>
                    </span>
                    <b>{d.minutes} min</b>
                  </li>
                ))}
            </ul>
          ) : (
            <>
              <p style={{ margin: '6px 0 16px' }}>Nothing here yet. Do one and it starts.</p>
              <MainButton text={`Start ${chosen(activity, minutes)}`} onPress={(from) => startAlone(from)} />
            </>
          )}
        </section>
        <section className="pad part card whole">
          <Big as="h2" text="About you" width={200} height={34} />
          <NameField label="Your name" />
          <ul className="past answers">
            <Row id="name" text="Friends find you as" value={handle || wish || 'No username yet'} />
            {[...must(about), ...more(about)].map((q) => (
              <Row key={q.id} id={q.id} text={q.ask.replace('\n', ' ')} value={answerOf(q, about)} skipped={about[q.id] === undefined} />
            ))}
          </ul>
          <p className="fine">Your answers and what you did stay on your phone. Online is only your name and username.</p>
        </section>
      </div>
      <div className="end" />
    </>
  );
}
