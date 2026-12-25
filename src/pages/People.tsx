import { useEffect, useState } from 'react';
import { App } from '../stage';
import { names } from '../app/activity';
import { withSample } from '../app/companion';
import { befriend, cheer, moveWith, sayYes, useInbox, useSheet } from '../app/inbox';
import { go } from '../app/nav';
import { SAMPLES } from '../app/people';
import { today, useStore } from '../app/store';
import { dayName, dayOf, daysBetween } from '../app/week';
import { Crew } from '../ui/Crew';
import { Hero } from '../ui/Hero';
import { Big, Link, MainButton, useLine } from '../ui/parts';
import { together, type Friend } from '../together';
import { whenIs } from './Group';
import { Addable } from './Streak';

const ago = (at: number) => {
  const day = dayOf(new Date(at));
  const n = daysBetween(day, today());
  return n < 1 ? 'today' : n === 1 ? 'yesterday' : n < 7 ? `on ${dayName(day, today())}` : `${n} days ago`;
};
const goWith = (id: string) => {
  withSample(id);
  go('ready', id);
};

/** A friend is in a workout right now. A tap, and the voice in their ear says it. */
export function Cheer({ friend }: { friend: Friend }) {
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (!sent) return;
    const timer = setTimeout(() => setSent(false), 15_000);
    return () => clearTimeout(timer);
  }, [sent]);
  const left = friend.moving ? Math.ceil((friend.moving.until - together.now()) / 60_000) : 0;
  if (left < 1) return null;
  return (
    <span className="cheer">
      {friend.name} is {friend.moving!.activity === 'home' ? 'exercising' : friend.moving!.activity === 'walk' ? 'walking' : 'riding'} now, {left} min to go.{' '}
      {sent ? <b>Sent.</b> : <Link onPress={() => (setSent(true), cheer(friend.phone))}>Cheer</Link>}
    </span>
  );
}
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
              <button type="button" className="d" onClick={() => useSheet.setState({ who: f })}>
                {f.name}
              </button>
              <span className="fine">
                {f.moving && f.moving.until > together.now() ? <Cheer friend={f} /> : howIsIt(f)}
                {f.send && (
                  <>
                    {' '}
                    <Link onPress={() => go('streak', f.send!.id)}>See it</Link>
                  </>
                )}
              </span>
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
        <p style={{ margin: '4px 0 6px' }}>{known ? 'Ask somebody you moved with. When they say yes, you two can keep a streak.' : 'Move with somebody once, then ask them here. Friends can keep a streak, only you two.'}</p>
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

/** Everybody you can move with: your own friends first, then people who did it earlier. */
export function People() {
  const friends = useStore((s) => s.friends);
  const { asks, groups } = useInbox();
  const waiting = asks.filter((a) => !a.mine && (a.answer === 'open' || a.answer === 'later'));
  const mine = groups.filter((g) => g.joined);
  const title = useLine(() => App.say('people.title').replace(', ', ',\n'));
  return (
    <>
      <Hero scene="liked35" words={title} high={0.52} line={0.4} />
      <header className="head">
        <h1 className="sr">{title}</h1>
        <p style={{ marginBottom: 16 }}>New people come with a link, no sign up, no app store. After that everything happens in here.</p>
        <MainButton text="Invite somebody new" onPress={(from) => go('room', 'new', from)} />
      </header>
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
      <Friends />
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
            Go with someone who did it earlier today. These four are samples, not real people.
          </p>
        </div>
        <Crew people={SAMPLES.map((p) => ({ id: p.id, name: p.name, sample: p, line: `${p.earlier}, ${p.doing}`, call: `Go with ${p.name}`, onGo: () => goWith(p.id) }))} />
        <p className="fine pad" style={{ marginTop: 14 }}>
          When you move together, others see a drawn figure, not you or your room. A picture of you goes out only when you send one to a friend. Friends also see when you are in a workout, so they can cheer.
        </p>
      </section>
      <div className="end" />
    </>
  );
}
