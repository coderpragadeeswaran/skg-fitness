/* Small things for two who move together: choosing the next move for the friend, and the high five at the end. */
import { useEffect, useRef, useState } from 'react';
import type { Person } from '../together';
import { together } from '../together';
import type { Session } from '../workout/session';
import { nice } from '../workout/sound';

/** In the rest you choose the next move of your friend, from what fits them today. Nobody has to: then the plan goes on. */
export function PickTheirs({ code, session, friend }: { code: string; session: Session; friend: Person }) {
  const [given, setGiven] = useState('');
  const offer = friend.offer?.block === session.block ? friend.offer : null;
  const tag = `${session.block}`;
  const time = session.resting && !session.breath && session.left > 4;
  if (!offer || !time || offer.moves.length < 2) return null;
  const mine = given.startsWith(tag + ':') ? given.slice(tag.length + 1) : '';
  return (
    <div className="pick-theirs" role="group" aria-label={`The next move for ${friend.name}`}>
      <p>{mine ? `${friend.name} gets: ${mine}` : `Pick ${friend.name}’s next move`}</p>
      {!mine &&
        offer.moves.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setGiven(`${tag}:${m}`);
              void together.give(code, m).catch(() => {});
            }}
          >
            {m}
          </button>
        ))}
    </div>
  );
}

const LINES: [string, string][] = [['You okay', '?'], ['Come on', '!'], ['Take your time', '.']]; // convex/rooms.ts counts them
/** What somebody who stopped gets to read and hear: "Sami says: You okay, Praga?" */
export const saidTo = (heard: { line: number; name: string }, me: string) => {
  const [words, end] = LINES[heard.line] ?? LINES[0];
  return `${heard.name || 'Your friend'} says: ${words}${me ? `, ${me}` : ''}${end}`;
};
/** A friend stopped. You may say one of three things, so there is nothing to type and nothing to misuse. */
export function Stopped({ code, friend }: { code: string; friend: Person }) {
  const [said, setSaid] = useState(-1);
  return (
    <div className="pick-theirs" role="group" aria-label={`Say something to ${friend.name}`}>
      <p aria-live="polite">{said < 0 ? `Hey, ${friend.name} stopped. Wanna say something?` : `${friend.name} hears: ${LINES[said].join('')}`}</p>
      {LINES.map(([words, end], i) => (
        <button
          key={words}
          type="button"
          onClick={() => {
            setSaid(i);
            void together.say(code, friend.id, i).catch(() => setSaid(-1));
          }}
        >
          {words + end.replace('.', '')}
        </button>
      ))}
    </div>
  );
}

const WAIT = 6000; // ms, then the finish card opens anyway
/** The end for two: both press, and the finish card opens. If one does not press, it opens by itself. */
export function HighFive({ code, friend, name, muted, onDone }: { code: string; friend?: Person; name: string; muted: boolean; onDone: () => void }) {
  const [me, setMe] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;
  const both = me && !!friend?.five;
  useEffect(() => {
    const timer = setTimeout(() => done.current(), WAIT);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!both) return;
    if (!muted) nice();
    const timer = setTimeout(() => done.current(), 1100);
    return () => clearTimeout(timer);
  }, [both, muted]);
  const press = () => {
    if (me) return;
    setMe(true);
    void together.five(code).catch(() => {});
  };
  return (
    <button type="button" className={'five' + (me ? ' me' : '') + (friend?.five ? ' them' : '') + (both ? ' both' : '')} onClick={press}>
      <span className="half">
        <span className="d">{both ? 'High' : name || 'You'}</span>
      </span>
      <span className="half">
        <span className="d">{both ? 'five' : friend?.name}</span>
      </span>
      <span className="say">{both ? '' : me ? `Waiting for ${friend?.name}` : `Done. Press for a high five with ${friend?.name}`}</span>
    </button>
  );
}
