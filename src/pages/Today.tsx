import { useEffect, useState } from 'react';
import { App } from '../stage';
import facts from '../app/facts.json';
import { alone, useCompanion, withSample } from '../app/companion';
import { useInbox, useSheet } from '../app/inbox';
import { go, useNav } from '../app/nav';
import { isLive, watchers } from '../app/live';
import { summary } from '../app/questions';
import { SAMPLES } from '../app/people';
import { daysAway, doneToday, today, useStore, weekMinutes } from '../app/store';
import { trial } from '../app/trial';
import { dayName, timeForWords } from '../app/week';
import { ACTIVITY, ORDER } from '../app/activity';
import { Hero, sceneNow } from '../ui/Hero';
import { showGreat } from '../ui/Over';
import { PersonView } from '../ui/Crew';
import { LiveLine } from '../ui/Live';
import { Big, Link, MainButton, Toggle, useLine } from '../ui/parts';
import type { Minutes } from '../workout/plan';

const TIMES: Minutes[] = [10, 6, 3];
const HELLO = ['{me},\nyou in?', '{min} min,\n{me}?', 'Hey\n{me}', 'Shoes on,\n{me}?'];
const HELLO_PLAIN = ['You\nin?', '{min} min?', 'Hey,\nyou', 'Shoes\non?'];
const FACT_AFTER = 15; // minutes in one week

/** The home of the app. Everything has a good answer already, so one tap on Go is enough. */
export function Today() {
  const [scene] = useState(sceneNow);
  const { log, greatDay, visits, moved, about } = useStore();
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
    return list[visits % list.length].replace('{me}', App.me).replace('{min}', String(useStore.getState().minutes));
  }, [done]);
  const hello = useLine(() => (done ? 'That was today. The rest of the day is yours.' : moved ? 'The plan moved to today for you.' : away ? App.say('back.hello') : (!log.length && summary(about)) || 'Your way, a friend beside you, one finish.'), [done]);

  return (
    <div className="today">
      <Hero scene={scene} words={words} />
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
  const { minutes, activity, room, about, set } = useStore();
  const beside = useCompanion((s) => s.beside);
  const pals = useInbox((s) => s.friends).filter((f) => f.state === 'yes');
  const live = watchers(pals).length;
  return (
    <>
      <div className="time" role="radiogroup" aria-label="How long">
        {TIMES.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={m === minutes} aria-label={`${m} minutes`} onClick={() => set({ minutes: m })}>
            <span className="d" data-carry={m === minutes ? 'time' : undefined} dangerouslySetInnerHTML={{ __html: App.digits(m) }} />
          </button>
        ))}
        <span className="unit fine">
          minutes,
          <br />
          you pick
        </span>
      </div>
      <div className="what" role="radiogroup" aria-label="What">
        {ORDER.map((a) => (
          <button key={a} type="button" role="radio" aria-checked={a === activity} onClick={() => set({ activity: a })}>
            {ACTIVITY[a].name}
          </button>
        ))}
      </div>
      {ACTIVITY[activity].short && <p className="fine tip">{ACTIVITY[activity].short}</p>}
      <Now />
      <Beside />
      <MainButton text="Go" carry onPress={(from) => go('workout', '', from)} />
      <div className="row" style={{ marginTop: 6 }}>
        <Link onPress={() => go('onemove')}>Just one move</Link>
        {pals.length > 0 && <Link onPress={() => useSheet.setState({ share: true })}>{live ? `Live for ${live}` : 'Share live'}</Link>}
        <Link onPress={() => go('people')}>{about.beside === 'new' ? 'Who is here?' : beside ? 'Bring a friend' : 'Find someone'}</Link>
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
/** Who moves beside you. */
function Beside() {
  const beside = useCompanion((s) => s.beside);
  const friends = useStore((s) => s.friends);
  const sample = SAMPLES.find((s) => s.name === beside?.name);
  return (
    <div className="with">
      {beside && <PersonView name={beside.name} sample={sample} at={friends.find((f) => f.name === beside.name)?.at} />}
      <div>
        <b>{beside ? `with ${beside.name}` : 'Just you today'}</b>
        <span className="fine">{beside ? beside.note : 'You and a beat. Also good'}</span>
      </div>
      <Link onPress={() => (beside ? alone() : withSample())}>{beside ? 'Go alone' : `With ${SAMPLES[0].name}`}</Link>
    </div>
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
        <MainButton small text="One more" onPress={(from) => go('workout', '', from)} />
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
