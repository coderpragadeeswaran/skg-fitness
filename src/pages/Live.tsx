/* Watching a friend, live. #/live/<their public id>. Only somebody they switched it on for gets anything from the server.
   There is no video. The phone knows the timeline of the workout, so a few words from the server are enough to move the same figure at the same second. */
import { useEffect, useMemo, useState } from 'react';
import { moveWith, useInbox } from '../app/inbox';
import { isLive } from '../app/live';
import { go } from '../app/nav';
import { together } from '../together';
import { CheerButton } from '../ui/Live';
import { Piece } from '../ui/Piece';
import { Big, Link, MainButton, useAwake } from '../ui/parts';
import { NO_LIMITS } from '../workout/moves';
import type { Minutes } from '../workout/plan';
import { Session } from '../workout/session';

export function Live({ arg }: { arg: string }) {
  const friend = useInbox((s) => s.friends).find((f) => f.phone === arg);
  const live = friend?.live;
  const [, draw] = useState(0);
  const back = () => go('people');
  useAwake();
  // the time runs out by itself when a phone went dark
  useEffect(() => {
    const timer = setInterval(() => draw((n) => n + 1), 5000);
    return () => clearInterval(timer);
  }, []);
  if (friend && live && isLive(friend)) return <Watch key={live.activity + live.minutes} arg={arg} />;
  const done = live?.done;
  return (
    <div className="one group">
      <div className="row">
        <Link onPress={back}>Back</Link>
      </div>
      <Big text={done ? `${friend!.name}\nis done` : 'Nothing live\nright now'} height={140} />
      <p>{done ? `${live.minutes} minutes. Nice to have you there.` : 'When a friend moves and lets you watch, you see it here.'}</p>
      <div className="space" />
      <MainButton key={String(done)} text={done && friend ? 'Move with me' : 'My friends'} onPress={() => (done && friend ? void moveWith({ phone: friend.phone }, friend.name) : back())} />
    </div>
  );
}

function Watch({ arg }: { arg: string }) {
  const friend = useInbox((s) => s.friends).find((f) => f.phone === arg)!;
  const live = friend.live!;
  const session = useMemo(() => new Session({ minutes: live.minutes as Minutes, activity: live.activity, room: NO_LIMITS, levels: {}, friend: null, now: together.now }), []);
  const [, draw] = useState(0);
  const [tone, setTone] = useState({ top: 'lit', low: 'lit' });
  session.tone = (top, low) => queueMicrotask(() => setTone({ top, low }));
  useEffect(() => session.watch(live), [live.at, live.move, live.paused, live.still]);
  useEffect(() => {
    const again = () => draw((n) => n + 1);
    const offs = [session.on('change', again), session.on('second', again)];
    session.start();
    return () => {
      offs.forEach((off) => off());
      session.stop();
    };
  }, [session]);
  const left = Math.max(0, session.length - session.at);
  const { move, resting } = session;
  return (
    <>
      <Piece kind="move" id="numeral" extra={{ session, me: friend.name }} />
      <div className="hud watching">
        <div className={'up ' + tone.top}>
          <div className="tools">
            <button type="button" onClick={() => go('people')}>
              Back
            </button>
            <span className="seen-by on">
              <i />
              {friend.name}, live
            </span>
          </div>
          <p className="d mv">{live.paused || live.still ? 'A short break' : move.name}</p>
          <p className="help">
            {resting && !live.paused ? 'Next. ' : ''}
            {Math.floor(left / 60)}:{String(Math.floor(left % 60)).padStart(2, '0')} to go, of {live.minutes} minutes
          </p>
        </div>
        <div className="watch-low">
          <CheerButton friend={friend} big />
        </div>
      </div>
    </>
  );
}
