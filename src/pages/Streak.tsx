/* A streak: one picture with what you did today, sent to the friends you tick. #/streak sends one, #/streak/<id> shows one you got. */
import { useEffect, useRef, useState } from 'react';
import { names } from '../app/activity';
import { openCamera, shrink, shrinkFile } from '../app/camera';
import { befriend, useInbox } from '../app/inbox';
import { go } from '../app/nav';
import { today, useStore } from '../app/store';
import { App } from '../stage';
import { together, type Friend } from '../together';
import { Big, Link, MainButton, NameField, Toggle } from '../ui/parts';

/** The photos of the finish cards, mixed: a streak is a finish card for one friend. A ride gets a bike, nothing else does. */
function photosNow(ride: boolean) {
  const bike = (photo: string) => App.sceneList.some((s: { photo: string; tags?: string[] }) => s.photo === photo && s.tags?.includes('ride'));
  return (App.plan.finish as string[]).filter((p) => bike(p) === ride).sort(() => Math.random() - 0.5);
}

export function Streak({ arg }: { arg: string }) {
  return arg ? <Got key={arg} id={arg} /> : <Send />;
}

/** The picture from edge to edge, with the words on it. */
function Picture({ src, photo, children }: { src?: string; photo?: string; children: React.ReactNode }) {
  const at = photo ? App.photos[photo]?.focus : null;
  return (
    <div className="shot">
      {(src || photo) && <img key={src ?? photo} src={src ?? App.img(photo)} alt="" style={at ? { objectPosition: `${at[0] * 100}% ${at[1] * 100}%` } : undefined} />}
      {children}
    </div>
  );
}

function Send() {
  const { log, name } = useStore();
  const friends = useInbox((s) => s.friends).filter((f) => f.state === 'yes');
  const done = log.filter((d) => d.day === today());
  const [from] = useState(() => {
    const given = App.data.forStreak as { photo?: string; own?: string } | undefined; // the picture of the finish card
    App.data.forStreak = undefined;
    const list = photosNow(done[done.length - 1]?.what === 'A ride');
    return { list: given?.photo ? [given.photo, ...list.filter((p) => p !== given.photo)] : list, own: given?.own };
  });
  const [n, setN] = useState(0);
  const [own, setOwn] = useState('');
  const [side, setSide] = useState<'user' | 'environment' | ''>(''); // which camera is open
  const [note, setNote] = useState('');
  const [failed, setFailed] = useState(false);
  const [ticked, setTicked] = useState<string[] | null>(null);
  const [sentTo, setSentTo] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (from.own) shrinkFile(from.own).then(setOwn, () => {});
  }, [from]);
  useEffect(() => {
    if (!side) return;
    let close = () => {};
    let on = true;
    openCamera(video.current!, side).then(
      (off) => (on ? (close = off) : off()),
      () => {
        if (!on) return;
        setSide('');
        setFailed(true);
        setNote('The camera did not open. One of our photos is just as good.');
      },
    );
    return () => {
      on = false;
      close();
    };
  }, [side]);

  if (!done.length)
    return (
      <div className="one group">
        <div className="row">
          <Link onPress={() => go('people')}>Back</Link>
        </div>
        <Big text={'Nothing yet\ntoday'} height={130} />
        <p>A streak is a picture with what you did today. Three minutes are enough, and just one move counts too.</p>
        <div className="space" />
        <MainButton
          text="Three minutes"
          onPress={() => {
            useStore.getState().set({ minutes: 3 });
            go('today');
          }}
        />
        <div className="row links">
          <Link onPress={() => go('onemove')}>Just one move</Link>
        </div>
      </div>
    );

  const did = done[done.length - 1].what;
  const minutes = done.reduce((sum, d) => sum + d.minutes, 0);
  const chosen = ticked ?? friends.filter((f) => f.days > 0 && !f.sent).map((f) => f.phone); // running streaks are ticked already
  const to = friends.filter((f) => chosen.includes(f.phone));
  const send = async () => {
    if (busy) return;
    if (!to.length) return setNote('Tick somebody first.');
    setBusy(true);
    try {
      const count = await together.friend.send(chosen, { scene: from.list[n], picture: own || undefined, did, minutes }, useStore.getState().name || 'Someone');
      if (count) setSentTo(to.map((f) => f.name));
      else setNote('They are not your friends any more.');
    } catch {
      setNote('It did not go out. Try again in a moment.');
    }
    setBusy(false);
  };
  const words = (
    <div className="on">
      <Big as="p" text={did} height={64} />
      <p>
        {minutes} min{name ? `, ${name}` : ''}
      </p>
    </div>
  );

  const both = friends.filter((f) => sentTo?.includes(f.name) && f.sent && f.got);
  if (sentTo)
    return (
      <div className="one streak">
        <div className="row">
          <Link onPress={() => go('people')}>Back</Link>
        </div>
        <Picture src={own || undefined} photo={from.list[n]}>
          {words}
        </Picture>
        <Big text={both[0] ? (both[0].days === 1 ? 'Day one' : `${both[0].days} days`) : 'Sent'} height={64} />
        <p>
          {both[0] ? `You and ${both[0].name} both sent today. ` : 'The number goes up when you both sent today. '}
          {names(sentTo, 4)} {sentTo.length > 1 ? 'see' : 'sees'} yours when they open the app.
        </p>
        <MainButton key="done" text="Done" onPress={() => go('people')} />
      </div>
    );

  return (
    <div className="one streak">
      <div className="row">
        <Link onPress={() => (side ? setSide('') : go('people'))}>{side ? 'Close the camera' : 'Back'}</Link>
        {side ? <Link onPress={() => setSide(side === 'user' ? 'environment' : 'user')}>Other side</Link> : <Link onPress={() => (own ? setOwn('') : setN((n + 1) % from.list.length))}>{own ? 'Our photo' : 'Another photo'}</Link>}
      </div>
      <Picture src={own || undefined} photo={side ? undefined : from.list[n]}>
        {side && <video ref={video} playsInline muted className={side === 'user' ? 'mirror' : ''} />}
        {words}
      </Picture>
      {side ? (
        <MainButton
          key="take"
          text="Take it"
          onPress={() => {
            try {
              setOwn(shrink(video.current!, side === 'user'));
              setNote('');
              setSide('');
            } catch {
              setNote('One moment, the camera is still waking up.');
            }
          }}
        />
      ) : (
        <>
          <div className="row">
            <Link onPress={() => (setNote(''), setSide('user'))}>{own ? 'Take it again' : 'Take a picture'}</Link>
            {failed && (
              <label className="lnk">
                From the phone
                <input
                  className="sr"
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) shrinkFile(URL.createObjectURL(file)).then(setOwn, () => setNote('This file is not a picture.'));
                  }}
                />
              </label>
            )}
          </div>
          {friends.length ? (
            <div className="togs who">
              {friends.map((f) => (
                <Toggle key={f.phone} on={chosen.includes(f.phone)} onPress={() => setTicked(chosen.includes(f.phone) ? chosen.filter((x) => x !== f.phone) : [...chosen, f.phone])}>
                  {f.name}
                  {f.days > 0 ? `, ${f.days}` : ''}
                </Toggle>
              ))}
            </div>
          ) : (
            <NoFriends />
          )}
          <p className="fine">{note || 'Only the friends you tick see it. After 24 hours the picture is deleted.'}</p>
          {friends.length > 0 && <MainButton key="send" text={to.length ? `Send to ${names(to.map((f) => f.name))}` : 'Send'} onPress={() => void send()} />}
        </>
      )}
    </div>
  );
}

/** People you moved with, who are not friends yet. */
export function Addable() {
  const known = useInbox((s) => s.friends);
  const list = useStore((s) => s.friends).filter((f) => f.id !== f.name && !known.some((k) => k.phone === f.id));
  return (
    <>
      {list.slice(0, 5).map((f) => (
        <li key={f.id}>
          <span className="d">{f.name}</span>
          <Link onPress={() => befriend(f.id)}>Add as friend</Link>
        </li>
      ))}
    </>
  );
}
function NoFriends() {
  const waiting = useInbox((s) => s.friends).filter((f) => f.state === 'waiting');
  const moved = useStore((s) => s.friends).some((f) => f.id !== f.name);
  const name = useStore((s) => s.name);
  return (
    <>
      <p>{waiting.length ? `${names(waiting.map((f) => f.name))} did not answer yet. Then you can send it.` : 'No friends here yet. Move with somebody once, then ask them.'}</p>
      {!name && <NameField label="Your name, for them" />}
      <ul className="roomies">
        <Addable />
      </ul>
      {!moved && <MainButton small text="Invite somebody" onPress={(el) => go('room', 'new', el)} />}
    </>
  );
}

/** What a friend sent you. Only the two of you can open it, and only for 24 hours. */
function Got({ id }: { id: string }) {
  const friend = useInbox((s) => s.friends).find((f) => f.send?.id === id);
  const [kept] = useState<{ f?: Friend }>({});
  if (friend) kept.f = friend; // it stays on the screen when it runs out while you look
  const f = kept.f;
  const [own, setOwn] = useState('');
  const sendId = f?.send?.id;
  const mine = f?.send?.own;
  useEffect(() => {
    if (!sendId) return;
    void together.friend.seen(sendId).catch(() => {});
    if (mine) together.friend.picture(sendId).then((data) => setOwn(data ?? ''), () => {});
  }, [sendId, mine]);
  if (!f?.send)
    return (
      <div className="one group">
        <div className="row">
          <Link onPress={() => go('people')}>Back</Link>
        </div>
        <Big text={'This one\nis gone'} height={130} />
        <p>Pictures between friends stay for 24 hours. Then they are deleted.</p>
      </div>
    );
  const s = f.send;
  return (
    <div className="one streak got">
      <div className="row">
        <Link onPress={() => go('people')}>Back</Link>
        {f.days > 0 && <b>{f.days === 1 ? 'Day one' : `${f.days} days, you two`}</b>}
      </div>
      <Picture src={own || undefined} photo={s.own ? undefined : s.scene || App.plan.finish[0]}>
        <div className="on">
          <Big as="p" text={s.did} height={64} />
          <p>
            {s.minutes} min, {f.name}
          </p>
        </div>
      </Picture>
      {f.sent ? (
        <MainButton key="ok" text="Nice" onPress={() => go('people')} />
      ) : (
        <>
          <p>Your turn. {f.days ? 'When you send one today too, the number goes up.' : 'When you send one today too, your streak begins.'}</p>
          <MainButton key="back" text={`Send ${f.name} one`} onPress={(el) => go('streak', '', el)} />
        </>
      )}
    </div>
  );
}
