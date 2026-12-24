import { useEffect, useMemo, useRef, useState } from 'react';
import { App } from '../stage';
import { useCompanion } from '../app/companion';
import { go } from '../app/nav';
import { SAMPLES } from '../app/people';
import { today, useStore } from '../app/store';
import { together, type Person } from '../together';
import { Piece } from '../ui/Piece';
import { useAwake } from '../ui/parts';
import { Session } from '../workout/session';
import { playAlong } from '../workout/sound';

const clock = (d: Date) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

/** The workout. The picture is a piece (src/pieces/move), the clock is a Session, this page is the words and buttons on top. */
export function Workout() {
  const { minutes, room, levels, muted, choices, set } = useStore();
  const companion = useCompanion.getState();
  const session = useMemo(() => new Session({ minutes, room, levels, friend: companion.beside, startsAt: companion.startsAt, now: together.now }), []);
  const sound = useRef<ReturnType<typeof playAlong> | null>(null);
  const [, draw] = useState(0);
  const [tone, setTone] = useState({ top: 'lit', low: 'lit' });
  const [asking, setAsking] = useState(false);
  const [mate, setMate] = useState<Person | null>(null);
  const way = useRef<HTMLDivElement>(null);
  useAwake();

  session.tone = (top, low) => queueMicrotask(() => setTone({ top, low }));

  useEffect(() => {
    const from = new Date();
    const again = () => draw((n) => n + 1);
    const offs = [
      session.on('change', again),
      session.on('second', () => way.current?.style.setProperty('--p', String(session.p))),
      session.on('end', () => {
        finish(session, from);
        if (companion.room) void together.tell(companion.room, { done: true });
        go('done');
      }),
    ];
    if (companion.room)
      offs.push(together.watch(companion.room, (r) => setMate(r?.people.find((p) => !p.me && p.name === companion.beside?.name) ?? null)));
    sound.current = playAlong(session, muted);
    session.start();
    // for a quick look at the end of a workout: #/today?skip in the address
    if (location.search.includes('skip')) session.skipTo(session.length - 8);
    return () => {
      offs.forEach((off) => off());
      sound.current?.stop();
      session.stop();
      useCompanion.setState({ room: '', startsAt: undefined });
    };
  }, [session]);

  const pause = () => {
    session.pause();
    if (companion.room) void together.tell(companion.room, { resting: session.paused });
  };
  const shift = (by: -1 | 1) => {
    session.shift(by);
    set({ levels: session.levels });
  };
  const { move, resting, paused, level, versions, families, block } = session;
  // two rooms need two people
  const picture = !companion.beside && choices.move === 'tworooms' ? 'shadow' : choices.move;
  const news = mate && (mate.done ? `${mate.name} is done` : !mate.here ? `${mate.name} is offline` : mate.resting ? `${mate.name} takes a breath` : '');

  return (
    <>
      <Piece kind="move" id={picture} extra={{ session }} />
      <div className="hud">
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
          <p className="d mv">{move.name}</p>
          <p className="help">{paused ? 'Take your time.' : resting ? move.help : ''}</p>
          {news && <p className="note">{news}</p>}
          <p id="now" className="sr" aria-live="polite">
            {resting ? `Next: ${move.name}` : move.name}
          </p>
        </div>
        <div className={'down ' + tone.low}>
          <button type="button" disabled={level === 0} onClick={() => shift(-1)}>
            Easier
          </button>
          <button type="button" onClick={pause}>
            {paused ? 'Go on' : 'Pause'}
          </button>
          <button type="button" disabled={level === versions.length - 1} onClick={() => shift(1)}>
            Harder
          </button>
        </div>
      </div>
      {asking && <Leave onStay={() => setAsking(false)} />}
    </>
  );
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

/** Writes it down and tells the finish card what happened. */
function finish(s: Session, from: Date) {
  const { beside, room } = useCompanion.getState();
  const to = new Date();
  const start = new Date(Math.min(from.getTime(), to.getTime() - s.minutes * 60_000));
  const sample = SAMPLES.find((p) => p.name === beside?.name);
  useStore.getState().finish({ minutes: s.minutes, what: 'Whole body', with: beside?.name, levels: s.levels });
  if (room && beside) useStore.getState().meet({ id: beside.name, name: beside.name, room, at: Date.now() });
  App.data.done = {
    kind: 'home',
    what: 'Whole body',
    min: s.minutes,
    from: clock(start),
    to: clock(to),
    day: new Date(today() + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long' }),
    me: 'here',
    friend: beside?.name ?? '',
    friendCity: sample?.city ?? '',
    friendDid: room ? 'there' : (beside?.note ?? ''),
    withWhom: beside ? `with ${beside.name}${room ? '' : `, ${beside.note}`}` : 'just me and a song',
  };
  if (beside) App.data.friend = beside.name;
}
