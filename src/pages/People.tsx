import { useEffect, useState } from 'react';
import { App } from '../stage';
import { names } from '../app/activity';
import { asAdult, asListed, befriend, moveWith, sayHello, sayYes, useInbox, useSheet } from '../app/inbox';
import { isLive, startSharing, stopSharing } from '../app/live';
import { go } from '../app/nav';
import { PRACTICE } from '../app/people';
import { today, useStore } from '../app/store';
import { dayName, dayOf, daysBetween } from '../app/week';
import { Crew } from '../ui/Crew';
import { Hero } from '../ui/Hero';
import { LiveLine } from '../ui/Live';
import { Big, Link, MainButton, useLine } from '../ui/parts';
import { together, type Found, type Friend } from '../together';
import { cleanHandle } from '../../convex/words';
import { whenIs } from './Group';
import { Addable } from './Streak';

const ago = (at: number) => {
  const day = dayOf(new Date(at));
  const n = daysBetween(day, today());
  return n < 1 ? 'today' : n === 1 ? 'yesterday' : n < 7 ? `on ${dayName(day, today())}` : `${n} days ago`;
};

const howIsIt = (f: Friend) =>
  f.state === 'waiting' ? 'asked, no answer yet' : f.sleeps ? 'asleep, wakes up when you both send' : f.sent && f.got ? 'you both sent today' : f.sent ? `waits for ${f.name}` : f.got ? `${f.name} sent, your turn` : f.days ? 'nothing yet today' : 'no streak yet';

/** Friends said yes to each other. The number is the streak of you two, nobody else sees it. */
function Friends() {
  const all = useInbox((s) => s.friends);
  const known = useStore((s) => s.friends).some((f) => f.id !== f.name);
  const list = all.filter((f) => f.state === 'yes' || f.state === 'waiting').sort((a, b) => b.days - a.days);
  const asking = all.filter((f) => f.state === 'asks');
  const away = all.filter((f) => f.state === 'blocked');
  return (
    <section className="part pad card">
      <Big as="h2" text="Friends" width={150} height={34} />
      <ul className="roomies pals">
        {asking.map((f) => (
          <li key={f.phone}>
            <span className="d">{f.name}</span>
            <span className="fine">
              wants to be friends <Link onPress={() => befriend(f.phone)}>Yes</Link> <Link onPress={() => void together.friend.remove(f.phone)}>No</Link>
            </span>
          </li>
        ))}
        {list.map((f) => (
          <li key={f.phone}>
            <span>
              <button type="button" className="d" onClick={() => useSheet.setState({ who: f.phone })}>
                {f.name}
              </button>
              <span className="fine">
                {isLive(f) ? <LiveLine friend={f} /> : `${f.here && f.state === 'yes' ? 'here now, ' : ''}${howIsIt(f)}`}
                {f.send && (
                  <>
                    {' '}
                    <Link onPress={() => go('streak', f.send!.id)}>See it</Link>
                  </>
                )}
              </span>
              {f.state === 'yes' && (
                <span className="fine sharing">
                  {f.shows ? (
                    <>
                      {f.name} can watch you live. <Link onPress={() => stopSharing(f)}>Stop</Link>
                    </>
                  ) : (
                    <Link onPress={() => startSharing(f)}>Share live</Link>
                  )}
                </span>
              )}
            </span>
            {f.days > 0 && (
              <span className={'days-two' + (f.sleeps ? ' asleep' : '')}>
                <span className="d">{f.days}</span>
                <span className="fine">{f.days === 1 ? 'day' : 'days'}</span>
              </span>
            )}
          </li>
        ))}
        <Addable />
      </ul>
      {!list.length && !asking.length && (
        <p style={{ margin: '4px 0 6px' }}>{known ? 'Ask somebody you moved with. When they say yes, you two can keep a streak.' : 'Find somebody below, or move with them once and ask them here. Friends can keep a streak, only you two.'}</p>
      )}
      {list.some((f) => f.state === 'yes') && <MainButton text="Send a streak" onPress={(el) => go('streak', '', el)} />}
      {away.map((f) => (
        <p key={f.phone} className="fine">
          {f.name} is blocked. <Link onPress={() => void together.friend.remove(f.phone)}>Undo</Link>
        </p>
      ))}
    </section>
  );
}

/** Somebody you found. Nothing starts and nobody is added before they say yes. */
function Someone({ one }: { one: Found }) {
  const known = useInbox((s) => s.friends).find((f) => f.phone === one.phone);
  const here = together.now() - one.seen < 60_000;
  return (
    <li>
      <span>
        <span className="d">{one.name}</span>
        <span className="fine">
          {one.handle && `${one.handle}, `}
          {here ? 'here now' : 'not here now'}
        </span>
      </span>
      <span className="fine two">
        {known?.state === 'yes' ? 'your friend' : known?.state === 'waiting' ? 'asked' : <Link onPress={() => befriend(one.phone)}>{known?.state === 'asks' ? 'Say yes' : 'Add friend'}</Link>}
        <Link onPress={() => asAdult(() => void moveWith({ phone: one.phone }, one.name))}>Move with me</Link>
      </span>
    </li>
  );
}
const AGAIN = 15_000; // ms, how often the list of who is here is asked for while it is open
/** By username, or whoever has the app open now. */
function Find() {
  const { listed, handle } = useStore();
  const [text, setText] = useState('');
  const [found, setFound] = useState<Found | null | undefined>(undefined); // null = nobody has this name
  const [list, setList] = useState<Found[] | null>(null);
  const [open, setOpen] = useState(false);
  const wanted = cleanHandle(text);
  const look = () => {
    if (wanted === handle) return setFound(null);
    together.find(wanted).then(setFound, () => useSheet.setState({ note: 'No connection. Try again in a moment.' }));
  };
  const show = open && listed;
  useEffect(() => {
    if (!show) return;
    const ask = () => void together.online().then(setList, () => {});
    void sayHello().then(ask, () => {}); // the server has to know first that you want to be in it
    const timer = setInterval(ask, AGAIN);
    return () => clearInterval(timer);
  }, [show]);
  return (
    <section className="part pad card find">
      <Big as="h2" text="Find somebody" width={260} height={34} />
      <form
        className="name"
        onSubmit={(e) => {
          e.preventDefault();
          (document.activeElement as HTMLElement | null)?.blur();
          if (wanted) look();
        }}
      >
        <input value={text} placeholder="Their username" aria-label="Their username" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" onChange={(e) => (setText(e.target.value), setFound(undefined))} />
        <button type="submit" className="lnk">
          Find
        </button>
      </form>
      <p className="fine" aria-live="polite">
        {found === null ? (wanted === handle ? 'That’s you.' : 'Nobody has this username. Every letter and number counts.') : handle && `Yours is ${handle}. Tell it to a friend.`}
      </p>
      {found && (
        <ul className="roomies">
          <Someone one={found} />
        </ul>
      )}
      {!show ? (
        <Link onPress={() => asListed(() => setOpen(true))}>Who is here now?</Link>
      ) : (
        <>
          <p className="now-here">Here now</p>
          <ul className="roomies">
            {list?.filter((one) => one.phone !== found?.phone).map((one) => (
              <Someone key={one.phone} one={one} />
            ))}
          </ul>
          <p className="fine">{!list ? 'Looking.' : list.length ? 'Everybody here is 18 or over and said yes to being in this list, you too. Nothing starts before both say yes.' : 'Nobody new right now. The list looks again by itself.'}</p>
        </>
      )}
    </section>
  );
}

/** Everybody you can move with: your own friends first, then the practice friends. */
export function People() {
  const friends = useStore((s) => s.friends);
  const meetNew = useStore((s) => s.about.beside) === 'new';
  const { asks, groups } = useInbox();
  const waiting = asks.filter((a) => !a.mine && (a.answer === 'open' || a.answer === 'later'));
  const mine = groups.filter((g) => g.joined);
  const title = useLine(() => App.say('people.title').replace(', ', ',\n'));
  return (
    <div className="folk">
      <Hero scene="liked35" words={title} high={0.52} line={0.4} />
      <header className="head">
        <h1 className="sr">{title}</h1>
        <p style={{ marginBottom: 16 }}>New people come with a link, no sign up, no app store. After that everything happens in here.</p>
        <MainButton text="Invite somebody new" onPress={(from) => go('room', 'new', from)} />
      </header>
      <div className="all">
        {waiting.length > 0 && (
          <section className="part pad card">
            <Big as="h2" text="They asked you" width={250} height={34} />
            <ul className="roomies">
              {waiting.map((a) => (
                <li key={a.id}>
                  <span className="d">{a.name}</span>
                  <span className="fine">
                    {a.here ? 'here now' : 'not here now'} <Link onPress={() => sayYes(a)}>Meet</Link>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {meetNew && <Find />}
        <Friends />
        {!meetNew && <Find />}
        <section className="part pad card">
          <Big as="h2" text={mine.length ? 'Your groups' : 'A group?'} width={mine.length ? 230 : 180} height={34} />
          <ul className="roomies">
            {mine.map((g) => (
              <li key={g.code}>
                <button type="button" className="d" onClick={() => go('group', g.code)}>
                  {g.name}
                </button>
                <span className="fine">{g.call ? 'the room is open' : g.plan ? whenIs(g.plan.at) : g.admin ? 'you lead' : names([g.from]) + ' leads'}</span>
              </li>
            ))}
          </ul>
          {!mine.length && <p style={{ margin: '4px 0 6px' }}>Friends, neighbours, the team. One says when, the others say “I’m in”, and all start on the same second.</p>}
          <Link onPress={() => go('group', 'new')}>Make a group</Link>
        </section>
      </div>
      {friends.length > 0 && (
        <section className="part">
          <div className="pad">
            <Big as="h2" text="Your people" width={230} height={34} />
          </div>
          <Crew
            people={friends.map((f) => ({ id: f.id, name: f.name, at: f.at, line: `together ${ago(f.at)}`, call: 'Again?', onGo: () => (f.id === f.name ? go('room', 'new') : void moveWith({ phone: f.id }, f.name)) }))}
          />
        </section>
      )}
      <section className="part">
        <div className="pad">
          <Big as="h2" text="Nobody free?" width={250} height={34} />
          <p className="fine" style={{ marginTop: 4 }}>
            Try it with a practice friend. These four are not real people, they follow fixed steps. So you can see how it goes, and then invite somebody.
          </p>
        </div>
        <Crew people={PRACTICE.map((p) => ({ id: p.id, name: p.name, practice: p, line: p.line, call: `Try it with ${p.name}`, onGo: () => go('room', 'try-' + p.id) }))} />
        <p className="fine pad" style={{ marginTop: 14 }}>
          When you move together, others see a drawn figure, not you or your room. A picture of you goes out only when you send one to a friend. A friend can watch a workout live only when you switch it on for them, and you can stop it any time.
        </p>
      </section>
      <div className="end" />
    </div>
  );
}
