import { useEffect, useState } from 'react';
import { App } from '../stage';
import facts from '../app/facts.json';
import { startAlone } from '../app/companion';
import { moveWith, useInbox, useSheet } from '../app/inbox';
import { go, useNav } from '../app/nav';
import { isLive, watchers } from '../app/live';
import { summary } from '../app/questions';
import { NOT_REAL, PRACTICE } from '../app/people';
import { daysAway, doneToday, today, useStore, weekMinutes } from '../app/store';
import { trial } from '../app/trial';
import { dayName, timeForWords } from '../app/week';
import { ACTIVITY, ORDER } from '../app/activity';
import { Hero, sceneNow } from '../ui/Hero';
import { showGreat } from '../ui/Over';
import { PersonView } from '../ui/Crew';
import { LiveLine } from '../ui/Live';
import { Big, Link, MainButton, Toggle, useLine } from '../ui/parts';
import { BigMinutes } from '../ui/Minutes';

const HELLO = ['{me},\nyou in?', 'Got a min,\n{me}?', 'Hey\n{me}', 'Shoes on,\n{me}?'];
const HELLO_PLAIN = ['You\nin?', 'Got a\nminute?', 'Hey,\nyou', 'Shoes\non?'];
/** Px above the bar for the line, the minutes, what, with whom, Go and the practice friend: all of it is seen without scrolling. */
const FREE = { phone: 420, laptop: 318 };
const CARD = { phone: 48, laptop: 66 }; // the edges of the one glass card in the black and lime looks
const TIP = 32; // on a phone the tip for a walk or a ride takes one line more
const FACT_AFTER = 15; // minutes in one week

/** The home of the app. Everything has a good answer already, so one tap on Go is enough. */
export function Today() {
  const [scene] = useState(sceneNow);
  const { log, greatDay, visits, moved, about, activity, minutes } = useStore();
  const lime = !!App.themes[useStore((s) => s.choices.theme)].lime;
  const fromAnswers = log.length ? '' : summary(about, { activity, minutes });
  const done = doneToday(log);
  const away = daysAway(log) > 3;

  useEffect(() => {
    if (!trial('greats') && !timeForWords(log.map((d) => d.day), greatDay, today())) return;
    const timer = setTimeout(() => useNav.getState().page === 'today' && showGreat(), 1400); // once a day, after the page has settled
    return () => clearTimeout(timer);
  }, []);

  const words = useLine(() => {
    const me = App.me && App.me.length < 11;
    if (done) return me ? `Done,\n${App.me}` : 'That\nwas it';
    const list = me ? HELLO : HELLO_PLAIN;
    return list[visits % list.length].replace('{me}', App.me);
  }, [done]);
  const hello = useLine(() => (done ? 'That was today. The rest of the day is yours.' : moved ? 'The plan moved to today for you.' : away ? App.say('back.hello') : fromAnswers || 'Your way, alone or with a friend.'), [done, fromAnswers]);

  const phone = App.device !== 'laptop';
  const frame = lime ? CARD[phone ? 'phone' : 'laptop'] : 0;
  const free = done ? undefined : phone ? FREE.phone + (ACTIVITY[activity].short ? TIP : 0) + frame : FREE.laptop + frame;

  return (
    <div className="today" style={free ? ({ '--free': free + 'px' } as React.CSSProperties) : undefined}>
      <Hero scene={scene} words={words} free={free} />
      <div className="pad under">
        <p className="hello">{hello}</p>
        {done ? <After /> : <Start />}
        <Week done={done} />
        <div className="end" />
      </div>
    </div>
  );
}

function Start() {
  const { minutes, activity, room, set } = useStore();
  const [mate, setMate] = useState<Mate | null>(null); // null = just me. Nobody else is ever picked for you
  const pals = useInbox((s) => s.friends).filter((f) => f.state === 'yes');
  const live = watchers(pals).length;
  const mates = useMates();
  return (
    <>
      <div className="choose">
        <BigMinutes now={minutes} onPick={(m) => set({ minutes: m })} />
        <div className="what" role="radiogroup" aria-label="What">
          {ORDER.map((a) => (
            <button key={a} type="button" role="radio" aria-checked={a === activity} onClick={() => set({ activity: a })}>
              {ACTIVITY[a].name}
            </button>
          ))}
        </div>
        {ACTIVITY[activity].short && <p className="fine tip">{ACTIVITY[activity].short}</p>}
        <Now />
        <Who mates={mates} mate={mate} onPick={setMate} />
        <MainButton key={mate?.id ?? 'me'} text={mate ? `Go with ${mate.name}` : 'Go'} carry onPress={(from) => (mate ? void moveWith({ phone: mate.id }, mate.name) : startAlone(from))} />
        {!mates.length && <TryIt />}
      </div>
      <div className="row" style={{ marginTop: 6 }}>
        <Link onPress={() => go('onemove')}>Just one move</Link>
        {pals.length > 0 && <Link onPress={() => useSheet.setState({ share: true })}>{live ? `Live for ${live}` : 'Share live'}</Link>}
      </div>
      {activity === 'home' && <section className="part card">
        <Big as="h2" text="My room" width={190} height={34} />
        <p className="fine" style={{ margin: '4px 0 2px' }}>
          Tick what is true. The moves change with it.
        </p>
        <div className="togs">
          <Toggle on={room.quiet} onPress={() => set({ room: { ...room, quiet: !room.quiet } })}>
            Be quiet
          </Toggle>
          <Toggle on={room.standing} onPress={() => set({ room: { ...room, standing: !room.standing } })}>
            Stay standing
          </Toggle>
          <Toggle on={room.clothes} onPress={() => set({ room: { ...room, clothes: !room.clothes } })}>
            Any clothes
          </Toggle>
        </div>
      </section>}
    </>
  );
}

/** Only when a friend moves right now and lets you watch. */
function Now() {
  const friend = useInbox((s) => s.friends).find(isLive);
  return friend ? <p className="now"><LiveLine friend={friend} /></p> : null;
}
interface Mate {
  id: string; // the public id of their phone
  name: string;
  here: boolean;
}
const most = () => (App.device === 'laptop' ? 3 : 2); // names next to "Just me", so it stays one line
/** The people you could ask now: friends who are here first, then the other friends, then people you moved with. */
function useMates(): Mate[] {
  const pals = useInbox((s) => s.friends).filter((f) => f.state === 'yes');
  const known = useStore((s) => s.friends).filter((f) => f.id !== f.name && !pals.some((p) => p.phone === f.id));
  return [...pals.map((f) => ({ id: f.phone, name: f.name, here: f.here })).sort((a, b) => Number(b.here) - Number(a.here)), ...known.map((f) => ({ id: f.id, name: f.name, here: false }))];
}
/** With whom: just you, or a friend who is asked first. */
function Who({ mates, mate, onPick }: { mates: Mate[]; mate: Mate | null; onPick: (mate: Mate | null) => void }) {
  const lookFor = useStore((s) => s.about.beside) === 'new';
  const now = mate && mates.find((m) => m.id === mate.id);
  return (
    <>
      <div className="what who" role="radiogroup" aria-label="With whom">
        <button type="button" role="radio" aria-checked={!mate} onClick={() => onPick(null)}>
          Just me
        </button>
        {mates.slice(0, most()).map((m) => (
          <button key={m.id} type="button" role="radio" aria-checked={m.id === mate?.id} className={m.here ? 'here' : ''} onClick={() => onPick(m)}>
            {m.name}
          </button>
        ))}
        <button type="button" className="more" onClick={() => (mates.length || lookFor ? go('people') : go('room', 'new'))}>
          {mates.length ? 'Others' : lookFor ? 'Who is here?' : 'Bring a friend'}
        </button>
      </div>
      {mate && <p className="fine asks" aria-live="polite">{now?.here ? `${mate.name} is here now and gets it at once.` : `${mate.name} is not here now and sees it later.`}</p>}
    </>
  );
}
/** Nobody to ask yet: a practice friend shows how it goes with two. */
function TryIt() {
  const arun = PRACTICE[0];
  return (
    <button type="button" className="with try" onClick={() => go('room', 'try-' + arun.id)}>
      <PersonView name={arun.name} practice={arun} />
      <span>
        <b>Try it with {arun.name}</b>
        <span className="fine">{NOT_REAL}</span>
      </span>
    </button>
  );
}

/** What stands here after today's workout: a small true fact now and then, and one more if you feel like it. */
function After() {
  const { log, factDay, factNo, set, name } = useStore();
  const week = weekMinutes(log);
  const [open] = useState(week >= FACT_AFTER);
  const fact = facts.facts[factNo % facts.facts.length];
  useEffect(() => {
    if (open && factDay !== today()) set({ factDay: today(), factNo: factNo + 1 });
  }, []);
  const shown = factDay === today() ? facts.facts[(factNo + facts.facts.length - 1) % facts.facts.length] : fact;
  const lead = facts.leadIns[shown.id.charCodeAt(3) % facts.leadIns.length];
  return (
    <>
      {open ? (
        <div className="fact part">
          <p>{(name ? lead.named : lead.plain).replace('{name}', name).replace('{minutes}', String(week))}</p>
          <p className="d">{shown.text}</p>
          <a className="fine" href={shown.url} target="_blank" rel="noreferrer">
            {shown.source}
          </a>
        </div>
      ) : null}
      <div className="row" style={{ marginTop: 16 }}>
        <MainButton small text="One more" onPress={(from) => startAlone(from)} />
        <Link onPress={() => go('wall')}>How did it go?</Link>
      </div>
    </>
  );
}

function Week({ done }: { done: boolean }) {
  const { plan, notToday } = useStore();
  const now = today();
  const free = !done && plan[0] === now;
  return (
    <section className="part card">
      <Big as="h2" text="This week" width={220} height={34} />
      <div className="days">
        {plan.map((d, i) => (
          <span key={d} className={'d' + (i === 0 ? ' next' : '')}>
            {dayName(d, now, false)}
          </span>
        ))}
      </div>
      <div className="row">
        <span className="fine">Life happens. The plan moves with you.</span>
        {free && <Link onPress={notToday}>Not today</Link>}
      </div>
    </section>
  );
}
