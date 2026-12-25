import { App } from '../stage';
import { startAlone } from '../app/companion';
import { go } from '../app/nav';
import { more, must, type Question } from '../app/questions';
import { today, useStore, weekMinutes, type Done } from '../app/store';
import { dayName } from '../app/week';
import { FAMILIES, type Family } from '../workout/moves';
import { Big, Link, MainButton, NameField } from '../ui/parts';

/** What you can do now that you could not do at the start: the first and the newest version of one family of moves. */
function change(log: Done[]): { then: string; now: string } | null {
  for (const family of ['push', 'legs', 'core', 'step'] as Family[]) {
    const seen = log.map((d) => d.levels[family]).filter((n) => n !== undefined);
    if (seen.length > 1 && seen[seen.length - 1] > seen[0]) return { then: FAMILIES[family][seen[0]].name, now: FAMILIES[family][seen[seen.length - 1]].name };
  }
  return null;
}

const answerOf = (q: Question, value: unknown) => {
  if (value === undefined) return 'open';
  if (Array.isArray(value)) return value.length ? q.options.filter((o) => value.includes(Number(o.id))).map((o) => o.text).join(', ') : 'any day';
  return q.options.find((o) => o.id === value)?.text ?? 'open';
};

/** Only for you. No points, no ranking, nothing to lose. */
export function You() {
  const { log, plan, name, handle, wish, about } = useStore();
  const now = today();
  const week = weekMinutes(log);
  const grown = change(log);
  return (
    <>
      <header className="head">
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
          <section className="pad part card then">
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
        <section className="pad part card">
          <Big as="h2" text="What’s next" width={230} height={34} />
          <div className="days">
            {plan.map((d, i) => (
              <span key={d} className={'d' + (i === 0 ? ' next' : '')}>
                {dayName(d, now, false)}
              </span>
            ))}
          </div>
          <p className="fine">Three easy days a week. If one does not happen, it moves.</p>
        </section>
        <section className="pad part card">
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
              <p style={{ margin: '6px 0 16px' }}>Nothing here yet. Go once and it starts.</p>
              <MainButton text="Go" onPress={(from) => startAlone(from)} />
            </>
          )}
        </section>
        <section className="pad part card">
          <Big as="h2" text="About you" width={200} height={34} />
          <NameField label="Your name" />
          {(handle || wish) && (
            <p>
              Friends find you as <b className="handle">{handle || wish}</b>
            </p>
          )}
          <ul className="past answers">
            {[...must(about), ...more(about)].map((q) => (
              <li key={q.id}>
                <span className="fine">{q.ask.replace('\n', ' ')}</span>
                <b>{answerOf(q, about[q.id])}</b>
              </li>
            ))}
          </ul>
          <div className="row">
            <Link onPress={() => go('hello', 'again')}>Change your answers</Link>
            {more(about).some((q) => about[q.id] === undefined) && <Link onPress={() => go('hello', 'more')}>Answer the rest</Link>}
          </div>
          <p className="fine">Your answers and what you did stay on your phone. Online is only your name and username.</p>
        </section>
      </div>
      <div className="end" />
    </>
  );
}
