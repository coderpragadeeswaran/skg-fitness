import { useEffect, useMemo, useRef, useState } from 'react';
import { App } from '../stage';
import { names } from '../app/activity';
import { CHEERS, useInbox } from '../app/inbox';
import { alone, useCompanion } from '../app/companion';
import { go } from '../app/nav';
import { NOT_REAL } from '../app/people';
import { today, useStore } from '../app/store';
import { trial } from '../app/trial';
import { together, type Person, type RoomView } from '../together';
import { isPractice } from '../together/practice';
import { tellWatchers } from '../app/live';
import { HighFive, PickTheirs, saidTo, Stopped } from '../ui/Duo';
import { SeenBy } from '../ui/Live';
import { Piece } from '../ui/Piece';
import { useAwake } from '../ui/parts';
import { Session } from '../workout/session';
import { playAlong } from '../workout/sound';

const clock = (d: Date) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

/** The workout. The picture is a piece (src/pieces/move), the clock is a Session, this page is the words and buttons on top. */
export function Workout() {
  const { minutes, activity, room, levels, muted, choices, set } = useStore();
  const companion = useCompanion.getState();
  const session = useMemo(() => new Session({ minutes, activity, room, levels, friend: companion.beside, startsAt: companion.startsAt, now: together.now }), []);
  const sound = useRef<ReturnType<typeof playAlong> | null>(null);
  const [, draw] = useState(0);
  const [tone, setTone] = useState({ top: 'lit', low: 'lit' });
  const [asking, setAsking] = useState(false);
  const [mates, setMates] = useState<Person[]>([]);
  const [shared, setShared] = useState<RoomView | null>(null);
  const [told, setTold] = useState(''); // a cheer, or what the friend chose. It goes away by itself
  const [five, setFive] = useState(false);
  const crew = useRef<Person[]>([]);
  const began = useRef(companion.mates); // who was with you at the start. The first one is the figure beside you
  const way = useRef<HTMLDivElement>(null);
  useAwake();

  session.tone = (top, low) => queueMicrotask(() => setTone({ top, low }));

  useEffect(() => {
    const from = new Date();
    const real = !!companion.startsAt && !isPractice(companion.room);
    let over = false;
    const again = () => draw((n) => n + 1);
    const quiet = tellWatchers(session, minutes); // before the rest, so they also hear the end
    const offs = [
      quiet,
      session.on('change', again),
      session.on('second', () => way.current?.style.setProperty('--p', String(session.p))),
      session.on('end', () => {
        over = true;
        finish(session, from);
        if (companion.room) void together.tell(companion.room, { done: true });
        if (companion.startsAt && crew.current.length === 1 && crew.current[0].here) setFive(true);
        else go('done');
      }),
    ];
    const known = new Set<string>();
    if (companion.room)
      offs.push(
        together.watch(companion.room, (r) => {
          const all = r?.people.filter((p) => !p.me && p.ready) ?? [];
          setMates(all);
          setShared(r);
          crew.current = all;
          if (r && companion.startsAt) {
            const beside = all.find((p) => p.id === began.current[0]?.id);
            session.friendStops(!beside?.here || beside.resting);
          }
          // you know each other from the first second, not only after the last one
          if (r && real) for (const { id, name } of all) if (!known.has(id)) known.add(id), useStore.getState().meet({ id, name, room: r.code, at: Date.now() });
          session.pauses = r?.pauses.map((p) => p.at) ?? [];
          // everybody who came in later is with you too
          useCompanion.setState((c) => (c.startsAt ? { mates: all.map(({ id, name }) => ({ id, name })) } : c));
        }),
      );
    sound.current = playAlong(session, muted);
    session.start();
    if (trial('skip') !== null) session.skipTo(session.length - 8);
    return () => {
      offs.forEach((off) => off());
      sound.current?.stop();
      session.stop();
      if (isPractice(companion.room) || (real && !over)) void together.leave(companion.room).catch(() => {}); // the others see that you left
      alone(); // the next one starts with nobody again
    };
  }, [session]);

  // two who exercise together: say which moves would fit me next, and take what the friend chose
  const duo = !!companion.startsAt && mates.length === 1 && mates[0].here;
  const swap = duo && activity === 'home' && !!shared && !shared.own;
  const me = shared?.people.find((p) => p.me);
  const { block, resting, breath } = session;
  useEffect(() => {
    if (!swap || !resting || !block) return;
    const moves = session.near();
    if (moves.length > 1) void together.offer(companion.room, block, moves).catch(() => {});
  }, [swap, resting, block]);
  const gift = me?.gift;
  useEffect(() => {
    if (!gift || gift.block !== session.block || !session.resting || !session.take(gift.move)) return;
    set({ levels: session.levels });
    setTold(`${mates[0]?.name} picked this one for you`);
    sound.current?.between(`${mates[0]?.name} picked ${gift.move} for you.`);
  }, [gift?.block, gift?.move]);

  // somebody stopped: say so, and they get what you answer
  const stopped = companion.startsAt ? mates.find((p) => p.resting && p.here && !p.done) : undefined;
  useEffect(() => {
    if (stopped) sound.current?.between(`${stopped.name} stopped.`);
  }, [stopped?.id]);
  const heardNow = session.paused ? me?.heard : null;
  useEffect(() => {
    if (heardNow) sound.current?.between(saidTo(heardNow, App.me));
  }, [heardNow?.at]);

  // a friend who is not in the workout can cheer
  const heard = useRef(together.now());
  useEffect(
    () =>
      useInbox.subscribe(({ friends }) => {
        for (const f of friends) {
          if (!f.cheer || f.cheer.at <= heard.current) continue;
          heard.current = f.cheer.at;
          const line = `${f.name} says: ${CHEERS[f.cheer.line % CHEERS.length]}${App.me ? `, ${App.me}` : ''}!`;
          setTold(line);
          sound.current?.between(line);
        }
      }),
    [],
  );
  useEffect(() => {
    if (!told) return;
    const timer = setTimeout(() => setTold(''), 7000);
    return () => clearTimeout(timer);
  }, [told]);

  const pause = () => {
    session.pause();
    if (companion.room) void together.tell(companion.room, { resting: session.paused });
  };
  const shift = (by: -1 | 1) => {
    session.shift(by);
    set({ levels: session.levels });
  };
  const { move, paused, families } = session;
  // two rooms need two people
  // and a walk or a ride happens on a road, not in front of a wall
  const picture = activity !== 'home' ? 'numeral' : !companion.beside && choices.move === 'tworooms' ? 'shadow' : choices.move;
  // on a bike nobody is drawn, so the name stands here
  const besideMe = session.friend && !session.drawn('friend') ? `with ${session.friend.name}, ${session.friend.note}` : '';
  const left = shared ? began.current.filter((b) => !mates.some((p) => p.id === b.id)).map((b) => b.name) : [];
  const news = (heardNow && saidTo(heardNow, App.me)) || told || (companion.startsAt && newsOf(mates, left)) || besideMe;
  const breaths = shared?.pauses.filter((p) => p.mine).length ?? 0;
  // in a pocket the screen gets touched: on the way the buttons sleep, one tap wakes them
  const asleep = useSleep(activity !== 'home' && !asking && !paused && !breath && !stopped);

  return (
    <>
      <Piece kind="move" id={picture} extra={{ session }} />
      {asleep.on && <button type="button" className="wake" aria-label="Show the buttons" onClick={asleep.wake} />}
      <div className={'hud' + (asleep.on ? ' asleep' : '')} onPointerDown={asleep.wake}>
        <div className={'up ' + tone.top}>
          <div className="way" ref={way} aria-hidden="true">
            {families.map((_, i) => (
              <i key={i} className={i < block ? 'gone' : i === block ? 'on' : ''} />
            ))}
          </div>
          <div className="tools">
            <button type="button" onClick={() => setAsking(true)}>
              Leave
            </button>
            <SeenBy />
            <button
              type="button"
              aria-pressed={!muted}
              onClick={() => {
                set({ muted: !muted });
                sound.current?.mute(!muted);
              }}
            >
              {muted ? 'Sound is off' : 'Sound is on'}
            </button>
          </div>
          <p className="d mv">{breath ? 'Breathe' : move.name}</p>
          <p className="help">{breath ? `With ${mates[0]?.name ?? 'your friend'}, ${breath} more. Then you both go on.` : paused ? 'Take your time.' : asleep.on ? 'Tap for the buttons' : resting || activity !== 'home' ? `${resting ? 'Next. ' : ''}${move.help}` : ''}</p>
          {news && <p className={'note' + (heardNow ? ' told heard' : told ? ' told' : '')} aria-live="polite">{news}</p>}
          <p id="now" className="sr" aria-live="polite">
            {resting ? `Next: ${move.name}` : move.name}
          </p>
        </div>
        {stopped && <Stopped key={stopped.id} code={companion.room} friend={stopped} />}
        {swap && !stopped && <PickTheirs code={companion.room} session={session} friend={mates[0]} />}
        {duo && paused && !stopped && !breath && breaths < 2 && (
          <div className="pick-theirs">
            <p>{mates[0].name} goes on.</p>
            <button
              type="button"
              onClick={() => {
                pause();
                void together.breathe(companion.room).catch(() => {});
              }}
            >
              Breathe with me, 10 seconds
            </button>
          </div>
        )}
        <div className={'down ' + tone.low}>
          <button type="button" disabled={session.softest} onClick={() => shift(-1)}>
            {activity === 'walk' ? 'Just walk' : 'Easier'}
          </button>
          <button type="button" onClick={pause}>
            {paused ? 'Go on' : 'Pause'}
          </button>
          <button type="button" disabled={session.strongest} onClick={() => shift(1)}>
            {activity === 'walk' ? 'Add a jog' : 'Harder'}
          </button>
        </div>
      </div>
      {five && <HighFive code={companion.room} friend={mates[0]} name={App.me} muted={muted} onDone={() => go('done')} />}
      {asking && <Leave onStay={() => setAsking(false)} />}
    </>
  );
}

/** One line about the others, the one that matters most. */
function newsOf(mates: Person[], left: string[]): string {
  const one = (text: string, list: Person[]) => (list.length ? `${names(list.map((p) => p.name))} ${list.length > 1 ? text.replace('is ', 'are ') : text}` : '');
  if (left.length) return `${names(left)} left. You can go on.`;
  return one('is offline', mates.filter((p) => !p.here && !p.done)) || one('is done', mates.filter((p) => p.done)) || one('stopped', mates.filter((p) => p.resting));
}

const SLEEP = 8000; // ms without a touch
function useSleep(may: boolean) {
  const [on, setOn] = useState(false);
  const [touch, setTouch] = useState(0);
  useEffect(() => {
    setOn(false);
    if (!may) return;
    const timer = setTimeout(() => setOn(true), SLEEP);
    return () => clearTimeout(timer);
  }, [may, touch]);
  return { on, wake: () => setTouch((n) => n + 1) };
}

function Leave({ onStay }: { onStay: () => void }) {
  return (
    <div className="leave" role="dialog" aria-label="Leave the workout">
      <button type="button" className="shade" aria-label="Stay" onClick={onStay} />
      <div className="sheet">
        <p className="d" style={{ fontSize: 'calc(var(--k) * 40px)', lineHeight: 1 }}>
          {App.me ? `All good, ${App.me}` : 'All good'}
        </p>
        <p style={{ margin: '6px 0 14px' }}>What you did today still counts for you. Stop here?</p>
        <div className="row">
          <button type="button" className="lnk" onClick={() => go('today')}>
            Yes, stop
          </button>
          <button type="button" className="lnk" onClick={onStay}>
            I’ll stay
          </button>
        </div>
      </div>
    </div>
  );
}

const WHAT = { home: 'Whole body', walk: 'A walk', ride: 'A ride' };
/** Writes it down and tells the finish card what happened. */
function finish(s: Session, from: Date) {
  const { beside, room, mates } = useCompanion.getState();
  const to = new Date();
  const start = new Date(Math.min(from.getTime(), to.getTime() - s.minutes * 60_000));
  const practice = isPractice(room);
  const what = s.activity === 'walk' && !s.softest ? 'Walk and jog' : WHAT[s.activity];
  const all = practice ? `${beside?.name}, practice friend` : mates.length ? names(mates.map((m) => m.name)) : beside?.name;
  useStore.getState().finish({ minutes: s.minutes, what, with: all, levels: s.levels });
  // a practice friend is nobody you know: not in your people, no streak
  if (!practice) for (const m of mates) useStore.getState().meet({ id: m.id, name: m.name, room, at: Date.now() });
  App.data.done = {
    kind: s.activity,
    what,
    min: s.minutes,
    from: clock(start),
    to: clock(to),
    day: new Date(today() + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long' }),
    me: 'here',
    friend: beside?.name ?? '',
    together: s.together,
    practice: practice ? NOT_REAL : '',
    friendDid: s.together ? 'there' : (beside?.note ?? ''),
    withWhom: beside ? `with ${s.together ? all : `${beside.name}, ${beside.note}`}` : 'just me and a beat',
  };
  if (beside) App.data.friend = beside.name;
}
