import { App } from '../stage';
import { go } from '../app/nav';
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

/** Only for you. No points, no ranking, nothing to lose. */
export function You() {
  const { log, plan, name } = useStore();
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
      <section className="pad part card" style={{ marginTop: 14 }}>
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
            <MainButton text="Go" onPress={(from) => go('workout', '', from)} />
          </>
        )}
      </section>
      <section className="pad part card">
        <NameField label="Your name" />
        <p className="fine">What you did stays on your phone.</p>
      </section>
      <div className="end" />
    </>
  );
}
