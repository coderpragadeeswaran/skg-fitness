/* Who can watch you, and watching a friend. */
import { useEffect, useState } from 'react';
import { cheer, useInbox, useSheet } from '../app/inbox';
import { isLive, startSharing, stopForAll, stopSharing, watchers, watchersText } from '../app/live';
import { go } from '../app/nav';
import { together, type Friend } from '../together';
import { Link, MainButton, Toggle } from './parts';

const PAUSE = 15_000; // ms, the server takes no second cheer before that
/** A tap, and the voice in their ear says it. */
export function CheerButton({ friend, big }: { friend: Friend; big?: boolean }) {
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (!sent) return;
    const timer = setTimeout(() => setSent(false), PAUSE);
    return () => clearTimeout(timer);
  }, [sent]);
  const send = () => (setSent(true), cheer(friend.phone));
  if (big) return sent ? <p className="d waiting">{friend.name} hears it</p> : <MainButton text="Cheer" onPress={send} />;
  return sent ? <b>Sent.</b> : <Link onPress={send}>Cheer</Link>;
}

const DOING = { home: 'exercising', walk: 'walking', ride: 'riding' };
/** One line about a friend who shares a workout with you, right now. */
export function LiveLine({ friend }: { friend: Friend }) {
  if (!isLive(friend)) return null;
  const { live, name, phone } = friend;
  const t = live!.t + (live!.still ? 0 : (together.now() - live!.at) / 1000);
  const left = Math.max(1, Math.ceil(live!.minutes - t / 60));
  return (
    <span className="cheer">
      {name} is {DOING[live!.activity]} now, {left} min to go. <Link onPress={() => go('live', phone)}>Watch live</Link> <CheerButton friend={friend} />
    </span>
  );
}

/** On the workout screen: always there while somebody can watch. */
export function SeenBy() {
  const friends = useInbox((s) => s.friends).filter((f) => f.state === 'yes');
  const list = watchers(friends);
  if (!friends.length) return null;
  return (
    <button type="button" className={'seen-by' + (list.length ? ' on' : '')} onClick={() => useSheet.setState({ share: true })}>
      {list.length ? (
        <>
          <i />
          <span>Live for {watchersText(list)}</span>
        </>
      ) : (
        'Share live'
      )}
    </button>
  );
}

/** Tick who may watch. */
export function ShareSheet() {
  const friends = useInbox((s) => s.friends).filter((f) => f.state === 'yes');
  const any = watchers(friends).length > 0;
  const close = () => useSheet.setState({ share: false });
  return (
    <>
      <p>{friends.length ? 'Only who you tick. They see your move, your time and a drawn figure. No camera.' : 'Nobody yet. You can share with friends, so ask somebody first.'}</p>
      <div className="togs who">
        {friends.map((f) => (
          <Toggle key={f.phone} on={f.shows} onPress={() => (f.shows ? stopSharing(f) : startSharing(f))}>
            {f.name}
          </Toggle>
        ))}
      </div>
      <MainButton text="Done" onPress={close} />
      <div className="row links">{any && <Link onPress={stopForAll}>Stop for all</Link>}</div>
    </>
  );
}
