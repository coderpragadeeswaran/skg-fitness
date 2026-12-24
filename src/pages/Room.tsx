import { useEffect, useRef, useState } from 'react';
import { useCompanion, withPerson, withSample } from '../app/companion';
import { NAME } from '../app/name';
import { go } from '../app/nav';
import { useStore } from '../app/store';
import { together, type RoomView } from '../together';
import { Big, Link, MainButton, NameField } from '../ui/parts';

/** The address a friend opens. The app itself may run inside the phone frame, so ?phone is left out. */
const linkTo = (code: string) => `${location.origin}${location.pathname}#/room/${code}`;
const clock = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

/** A place for two or more: one link, one start. #/room/new makes one, #/room/K7PQM opens one. */
export function Room({ arg }: { arg: string }) {
  const [code, setCode] = useState(arg === 'new' ? '' : arg.toUpperCase());
  const [room, setRoom] = useState<RoomView | null | undefined>(undefined); // undefined = still looking
  const [note, setNote] = useState('');
  const { name, minutes } = useStore();
  const left = useRef(false);

  useEffect(() => {
    let off = () => {};
    let gone = false;
    const open = async () => {
      const id = code || (await together.create(minutes, name || 'A friend'));
      if (gone) return;
      if (!code) {
        history.replaceState(null, '', '#/room/' + id); // a reload opens the same room
        setCode(id);
        return; // this effect runs again with the code
      }
      await together.join(id, name || 'A friend');
      if (!gone) off = together.watch(id, setRoom);
    };
    open().catch(() => !gone && setNote('No connection. Check the internet and open the link again.'));
    return () => {
      gone = true;
      off();
    };
  }, [code, name]);

  // somebody pressed "Start together": everybody goes, on the same second
  useEffect(() => {
    if (!room?.startsAt || left.current) return;
    if (together.now() > room.startsAt + 20_000) return; // that one is over or too far on
    left.current = true;
    const other = room.people.find((p) => !p.me && p.here);
    withPerson(other?.name ?? '', 'right now', room.code, room.startsAt);
    if (!other) useCompanion.setState({ beside: null });
    useStore.getState().set({ minutes: room.minutes });
    go('workout');
  }, [room]);

  const others = room?.people.filter((p) => !p.me && p.here) ?? [];
  const share = async () => {
    const data = { title: NAME, text: `${room?.minutes ?? minutes} minutes, you and me?`, url: linkTo(code) };
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share(data);
      await navigator.clipboard.writeText(data.url);
      setNote('Copied. Send it to them.');
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setNote('Hold the link to copy it.');
    }
  };
  const leave = () => {
    withSample();
    go('people');
  };

  return (
    <div className="one room" style={{ overflow: 'auto' }}>
      <div className="row">
        <Link onPress={leave}>Back</Link>
        <span className="fine">{together.live ? '' : 'Test room, two windows'}</span>
      </div>
      {room === null ? (
        <>
          <Big text={'This link\nis empty'} height={170} />
          <p style={{ margin: '10px 0 18px' }}>Maybe a letter is missing. Or make a new one, it takes a second.</p>
          <MainButton text="New room" onPress={() => go('room', 'new')} />
        </>
      ) : (
        <>
          <Big text={others.length ? `${others[0].name}\nis here` : 'You and\nwho?'} height={190} />
          <p style={{ margin: '12px 0 18px' }}>
            {room?.minutes ?? minutes} minutes. Same moves, same second, each your own version.
          </p>
          <ul className="roomies">
            {room?.people.map((p) => (
              <li key={p.id}>
                <span className="d">{p.me ? name || 'You' : p.name}</span>
                <span className="fine">{p.here ? (p.me ? 'you' : 'ready') : 'away for a moment'}</span>
              </li>
            ))}
          </ul>
          {!name && <NameField label="Your name, for them" />}
          <div style={{ flex: 1, minHeight: 18 }} />
          {code && (
            <div className="row">
              <span className="fine" style={{ userSelect: 'text', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {linkTo(code).replace(/^https?:\/\//, '')}
              </span>
              <Link onPress={share}>{others.length ? 'Invite more' : 'Copy'}</Link>
            </div>
          )}
          <p className="fine" aria-live="polite" style={{ minHeight: 20, marginBottom: 6 }}>
            {note || (others.length ? '' : 'They can also join later, or do it tomorrow beside your run.')}
          </p>
          {others.length ? <MainButton key="start" text="Start together" onPress={() => void together.begin(code)} /> : <MainButton key="send" text="Send the link" onPress={() => void share()} />}
          {!others.length && (
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <Link onPress={() => void together.begin(code)}>Start without waiting</Link>
              {room?.runs[0] && (
                <Link
                  onPress={() => {
                    withPerson(room.runs[0].name, `did it at ${clock(room.runs[0].at)}`);
                    useStore.getState().set({ minutes: room.minutes });
                    go('workout');
                  }}
                >
                  Go with {room.runs[0].name}, {clock(room.runs[0].at)}
                </Link>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
