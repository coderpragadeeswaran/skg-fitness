import { useEffect, useRef, useState } from 'react';
import { ACTIVITY, clock, ing, names } from '../app/activity';
import { alone, startAlone, useCompanion, withEarlier } from '../app/companion';
import { useInbox } from '../app/inbox';
import { NAME } from '../app/name';
import { go } from '../app/nav';
import { NOT_REAL, PRACTICE } from '../app/people';
import { useStore } from '../app/store';
import { together, type Ask, type Pick, type RoomView } from '../together';
import { isPractice, practiceCode, usePractice } from '../together/practice';
import { meIn, othersIn, stepOf } from '../together/step';
import { Length } from '../ui/Minutes';
import { Strips } from '../ui/Strips';
import { Big, Link, MainButton, NameField } from '../ui/parts';
import { nice, unlockSound } from '../workout/sound';

/** The address a friend opens. The app itself may run inside the phone frame, so ?phone is left out. */
export const linkTo = (page: string, code: string) => `${location.origin}${location.pathname}#/${page}/${code}`;
/** Gives the link to the phone's own share menu, or copies it. Gives back what to tell. */
export async function send(text: string, url: string): Promise<string> {
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ title: NAME, text, url });
      return '';
    }
    await navigator.clipboard.writeText(url);
    return 'Copied. Send it to them.';
  } catch (e) {
    return (e as Error).name === 'AbortError' ? '' : 'Hold the link to copy it.';
  }
}

/** Where people meet before a workout. #/room/new makes a room, #/room/K7PQM opens one. The rules are in convex/meeting.ts. */
export function Room({ arg }: { arg: string }) {
  const [code, setCode] = useState(arg === 'new' ? '' : arg.toUpperCase());
  const [room, setRoom] = useState<RoomView | null | undefined>(undefined); // undefined = still looking
  const [note, setNote] = useState('');
  const { name, minutes } = useStore();
  const practice = isPractice(code) ? PRACTICE.find((p) => practiceCode(p.id) === code) : undefined;
  const tries = usePractice((s) => s.ask);
  const ask = useInbox((s) => s.asks.find((a) => a.mine && a.code === code));
  const started = useRef(false);
  const inRoom = useRef('');

  useEffect(() => {
    let off = () => {};
    let gone = false;
    const open = async () => {
      if (!code) {
        const id = await together.create(minutes);
        if (gone) return;
        history.replaceState(null, '', '#/room/' + id); // a reload opens the same room
        return setCode(id); // this effect runs again with the code
      }
      if (practice) await together.practice(practice, minutes);
      await together.join(code, name || 'A friend');
      inRoom.current = code;
      if (!gone) off = together.watch(code, setRoom);
    };
    open().catch(() => !gone && setNote('No connection. Check the internet and open the link again.'));
    return () => {
      gone = true;
      off();
    };
  }, [code, name]);
  // gone from this page without a start: the others should know
  useEffect(() => () => void (!started.current && inRoom.current && together.leave(inRoom.current).catch(() => {})), []);

  const me = room ? meIn(room) : undefined;
  const leads = !!room?.lead && room.lead === me?.id;
  const late = room ? othersIn(room).filter((p) => !p.ready).length : 0; // still hop in before the first second

  /** Into the workout, on the shared second. Also later, when it already runs. */
  const enter = (r: RoomView) => {
    if (started.current) return;
    started.current = true;
    const mates = othersIn(r).filter((p) => p.ready); // only those who said yes
    const mine = r.activity ?? (me?.pick && me.pick !== 'any' ? me.pick : 'home');
    const first = mates[0];
    const theirs = r.own && first?.pick && first.pick !== 'any' && first.pick !== mine ? first.pick : undefined;
    useCompanion.setState({
      beside: first ? { name: first.name, note: practice ? 'practice friend' : mates.length > 1 ? `and ${mates.length - 1} more, right now` : theirs ? `${ACTIVITY[theirs].ing}, right now` : 'right now', activity: theirs } : null,
      room: r.code,
      startsAt: r.startsAt ?? undefined,
      mates: mates.map(({ id, name }) => ({ id, name })),
    });
    useStore.getState().set({ minutes: r.minutes, activity: mine });
    go('workout');
  };
  // everybody said yes: all go, on the same second
  useEffect(() => {
    if (!room?.startsAt || !me?.ready || started.current) return;
    if (together.now() > room.startsAt + 30_000) return; // too far on, the page offers to hop in
    const timer = setTimeout(() => enter(room), Math.max(0, room.startsAt - together.now()));
    return () => clearTimeout(timer);
  }, [room?.startsAt, me?.ready, late]);
  // the five seconds: who said yes tells the server when they are over
  useEffect(() => {
    if (!room?.countTo || room.startsAt || !me?.ready) return;
    let timer = 0;
    const ring = () => {
      void together.go(code).catch(() => {});
      timer = window.setTimeout(ring, 700); // until the start is there
    };
    timer = window.setTimeout(ring, Math.max(0, room.countTo - together.now()) + 60);
    return () => clearTimeout(timer);
  }, [room?.countTo, room?.startsAt, me?.ready]);
  // a happy sound when the picks meet
  const news = room?.news && `${room.round}${room.news.kind}`;
  const heard = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (news && heard.current !== undefined && news !== heard.current && !useStore.getState().muted) nice();
    if (room) heard.current = news;
  }, [news, !room]);

  const leave = () => {
    alone();
    go('people');
  };
  const goAlone = () => {
    if (me?.pick && me.pick !== 'any') useStore.getState().set({ activity: me.pick });
    useStore.getState().set({ minutes: room?.minutes ?? minutes });
    startAlone(null, practice ? '' : code);
  };
  const invite = () => void send(`${room?.minutes ?? minutes} minutes, you and me?`, linkTo('room', code)).then(setNote);

  if (room === null && !practice)
    return (
      <div className="one room meet">
        <div className="row">
          <Link onPress={leave}>Back</Link>
        </div>
        <Big text={'This link\nis empty'} height={150} />
        <p>Maybe a letter is missing. Or make a new one, it takes a second.</p>
        <div className="space" />
        <MainButton text="New room" onPress={() => go('room', 'new')} />
      </div>
    );

  const step = room ? stepOf(room, together.now()) : 'alone';
  const set = room && (!room.lead || leads) && step !== 'running' ? (m: number) => void together.minutes(code, m) : undefined;
  return (
    <div className={'one room meet step-' + step}>
      <div className="row">
        <Link onPress={leave}>{step === 'alone' ? 'Back' : 'Leave'}</Link>
        <span className="fine">{together.live || practice ? '' : 'Test room, two windows'}</span>
        <Length now={room?.minutes ?? minutes} onPick={set} />
      </div>
      {practice && <p className="fine not-real">{`${practice.name}: ${NOT_REAL}`}</p>}
      {practice && step === 'alone' ? (
        <>
          <Big text={tries === 'yes' ? `${practice.name}\nsaid yes` : `Waiting for\n${practice.name}`} height={150} />
          <p aria-live="polite">{tries === 'yes' ? 'On the way to this room.' : 'You asked. With a real friend it is the same: nothing starts before you both say yes.'}</p>
          <div className="space" />
          <MainButton text="Go alone for now" onPress={goAlone} />
        </>
      ) : room && step !== 'alone' ? (
        <Meet room={room} step={step} leads={leads} onGoAlone={goAlone} onEnter={() => (void together.hop(code), enter(room))} onInvite={invite} note={note} />
      ) : ask ? (
        <Asking ask={ask} onGoAlone={goAlone} onLeave={leave} onInvite={invite} note={note} />
      ) : (
        <>
          <Big text={leads ? 'Calling\nthem' : 'You and\nwho?'} height={150} />
          <p>
            {leads
              ? 'Everybody in the group who has the app open gets it now. The others see it when they open the app.'
              : 'Send the link. When they open it you see it here, then you both pick what to do.'}
          </p>
          {!name && <NameField label="Your name, for them" />}
          <div className="space" />
          {code && !leads && (
            <span className="fine address">{linkTo('room', code).replace(/^https?:\/\//, '')}</span>
          )}
          <p className="fine told" aria-live="polite">
            {note || (leads ? '' : 'They can also come later and do it beside yours.')}
          </p>
          {leads ? <MainButton key="alone" text="Go alone" onPress={goAlone} /> : <MainButton key="send" text="Send the link" onPress={invite} />}
          <div className="row links">
            {!leads && <Link onPress={goAlone}>Go alone for now</Link>}
            {room?.runs[0] && (
              <Link
                onPress={() => {
                  withEarlier(room.runs[0].name, `did it at ${clock(room.runs[0].at)}`);
                  useStore.getState().set({ minutes: room.minutes });
                  go('ready', 'earlier');
                }}
              >
                Beside {room.runs[0].name}, {clock(room.runs[0].at)}
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** You asked somebody. What they said, and only what is true about them. */
function Asking({ ask, onGoAlone, onLeave, onInvite, note }: { ask: Ask; onGoAlone: () => void; onLeave: () => void; onInvite: () => void; note: string }) {
  const { name, answer, here, last } = ask;
  const big = { open: `Waiting for\n${name}`, yes: `${name}\nsaid yes`, later: `${name} says\nlater`, no: `Not now,\nsays ${name}` }[answer];
  const text = {
    open: here ? `${name} has the app open and sees it now. Nothing starts before you both say yes.` : `${name} is not here right now. They see it when they open the app.`,
    yes: here ? 'On the way to this room.' : `But ${name} is not here right now. Wait a little, or go alone and meet another time.`,
    later: 'Good. The request stays for today, they can come here any time.',
    no: 'All good, everybody has those days. Go alone, or ask somebody else.',
  }[answer];
  return (
    <>
      <Big text={big} height={150} />
      <p aria-live="polite">{text}</p>
      <div className="space" />
      <p className="fine told" aria-live="polite">
        {note}
      </p>
      <MainButton text={answer === 'no' ? 'Ask somebody else' : 'Go alone for now'} onPress={answer === 'no' ? onLeave : onGoAlone} />
      <div className="row links">
        {answer === 'no' ? (
          <Link onPress={onGoAlone}>Go alone</Link>
        ) : (
          <Link
            onPress={() => {
              void together.answer(ask.id, 'gone');
              onLeave();
            }}
          >
            Take it back
          </Link>
        )}
        {last ? (
          <Link
            onPress={() => {
              withEarlier(name, `did it at ${clock(last.at)}`);
              useStore.getState().set({ activity: last.activity });
              go('ready', 'earlier');
            }}
          >
            Beside the one from {clock(last.at)}
          </Link>
        ) : (
          !ask.stranger && <Link onPress={onInvite}>Send the link</Link>
        )}
      </div>
    </>
  );
}

interface MeetProps {
  room: RoomView;
  step: ReturnType<typeof stepOf>;
  leads: boolean;
  onGoAlone: () => void;
  onEnter: () => void;
  onInvite: () => void;
  note: string;
}
/** Somebody is here: pick, talk it over, say yes, start. */
function Meet({ room, step, leads, onGoAlone, onEnter, onInvite, note }: MeetProps) {
  const [again, setAgain] = useState(-1); // the round in which you wanted something else
  const me = meIn(room)!;
  const others = othersIn(room);
  const two = others.length === 1;
  const them = names(others.map((p) => p.name));
  const first = others[0]?.name ?? '';
  const pick = (p: Pick) => {
    setAgain(-1);
    void together.pick(room.code, p, room.round);
  };
  const yes = () => {
    unlockSound(); // the voice of the shared start needs a tap on every phone
    void together.ready(room.code, room.round);
  };
  const nameOf = (id: string) => room.people.find((p) => p.id === id);
  const yeses = others.filter((p) => p.ready).map((p) => p.name);
  const seconds = useSeconds(step === 'running' ? room.startsAt : room.countTo); // one countdown, down to the first second
  const waiting = others.filter((p) => !p.ready).map((p) => p.name);
  // in a group everybody stands on the strip of the admin
  const strips = room.people.filter((p) => p.here && (step !== 'running' || p.ready)).map((p) => ({ name: p.me ? 'You' : p.name, pick: room.lead ? room.activity : p.pick }));

  if (step === 'running') {
    if (me?.ready)
      return (
        <>
          <Big text={'Here\nwe go'} height={190} />
          <p>{others.some((p) => !p.ready) ? `${names(others.filter((p) => !p.ready).map((p) => p.name))} can still hop in.` : 'Everybody said yes. All on the same second.'}</p>
          <Strips on={strips} chosen={room.own ? null : room.activity} count={seconds} />
          {room.own && <p className="d waiting">{seconds}</p>}
        </>
      );
    const inIt = others.filter((p) => p.ready).map((p) => p.name);
    const left = Math.max(1, Math.round(room.minutes - (together.now() - room.startsAt!) / 60_000));
    return (
      <>
        <Big text={inIt.length > 1 ? 'They are\nmoving' : `${names(inIt)}\nis moving`} height={150} />
        <p>
          {names(inIt)}, {room.own ? 'each their own' : ing(room.activity)}, {left} {left === 1 ? 'minute' : 'minutes'} to go. You can still come in, at this second.
        </p>
        <Strips on={strips} chosen={room.activity} />
        <MainButton text="Hop in" onPress={() => (unlockSound(), onEnter())} />
      </>
    );
  }
  if (step === 'quiet') {
    const who = room.gone[0] ?? room.people.find((p) => !p.me)?.name ?? 'Your friend';
    return (
      <>
        <Big text={room.gone.length ? `${who} had\nto go` : `${who}\nwent quiet`} height={150} />
        <p>{room.gone.length ? 'Stay here if you think they come back, or go alone.' : 'Maybe the phone is in the pocket for a moment. You see it here when they are back.'}</p>
        <div className="space" />
        <p className="fine told">{note}</p>
        <MainButton text="Go alone" onPress={onGoAlone} />
        <div className="row links">
          {!isPractice(room.code) && <Link onPress={onInvite}>Send the link again</Link>}
        </div>
      </>
    );
  }
  if (step === 'pick' || again === room.round) {
    const done = others.filter((p) => p.picked).map((p) => p.name);
    return (
      <>
        <Big text={'What do you\nfeel like?'} height={130} />
        <p>
          {room.lead ? 'You pick for the group.' : done.length ? `${names(done)} picked already. You see it after yours.` : `${them} ${two ? 'is' : 'are'} here and ${two ? 'picks' : 'pick'} too.`}
        </p>
        <Strips on={again === room.round ? strips : []} mine={me.pick} onPick={pick} />
        <div className="row links">
          <Link onPress={() => pick('any')}>{room.lead ? 'Surprise us' : 'I don’t mind, you choose'}</Link>
          {again === room.round && <Link onPress={() => setAgain(-1)}>Never mind</Link>}
        </div>
      </>
    );
  }
  if (step === 'wait') {
    const slow = others.filter((p) => !p.picked).map((p) => p.name);
    return (
      <>
        <Big text={`${names(slow, 1)}\n${slow.length > 1 ? 'pick' : 'picks'} now`} height={130} />
        <p>You said {ing(me.pick)}. You can still change it.</p>
        <Strips on={strips} mine={me.pick} onPick={pick} />
        <div className="row links">{me.pick !== 'any' && <Link onPress={() => pick('any')}>I don’t mind, you choose</Link>}</div>
      </>
    );
  }
  if (step === 'differ') {
    const theirs = others.find((p) => p.pick !== 'any' && p.pick !== me.pick);
    const want = theirs?.pick as keyof typeof ACTIVITY;
    const stayers = others.filter((p) => p.stays).map((p) => p.name);
    return (
      <>
        <Big text={two ? `${first} wants\n${ing(want)}` : 'Different\nwishes'} height={130} />
        <p aria-live="polite">
          {me.stays
            ? `You stay with ${ing(me.pick)}. ${them} can change, or stay too. Then each does their own, with the same start.`
            : stayers.length
              ? `${names(stayers)} ${stayers.length > 1 ? 'stay' : 'stays'} with that. Change, or stay too: then each does their own, with the same start.`
              : `You said ${ing(me.pick)}. Are you in, or do you wait if ${two ? first : 'somebody'} changes?`}
        </p>
        <Strips on={strips} mine={me.pick} onPick={pick} />
        <MainButton key={want} text={two ? `${ACTIVITY[want].with} with ${first}` : `Join ${ACTIVITY[want].ing}`} onPress={() => pick(want)} />
        <div className="row links">{me.stays ? <span className="fine">You wait for {them}</span> : <Link onPress={() => void together.stay(room.code, room.round)}>I stay with mine</Link>}</div>
      </>
    );
  }

  // agreed, or each their own: only the yes is missing
  const what = ing(room.activity);
  const who = room.news ? nameOf(room.news.who) : undefined;
  const mine = !!who?.me;
  const [big, why] = ((): [string, string] => {
    switch (room.news?.kind) {
      case 'jinx':
        return ['Jinx!', two ? `You both said ${what}.` : `All of you said ${what}.`];
      case 'swapped':
        return ['Ha ha, you\nswapped :)', `You both changed at the same moment. So both is fine for you. The app says ${what}.`];
      case 'changed':
        return mine ? [`Good one,\n${what}`, `You went with ${two ? first : 'the others'}.`] : [`${who?.name ?? first}\nis in`, `${who?.name ?? first} changed to ${what} for you.`];
      case 'any':
        return [`${what[0].toUpperCase() + what.slice(1)}\nit is`, mine ? `${two ? first : 'The others'} picked it, you were fine with anything.` : `${who?.name ?? first} is fine with anything.`];
      case 'own':
        return ['Each\nyour own', `You ${me.pick === 'home' ? 'exercise' : me.pick === 'walk' ? 'walk' : 'ride'}, ${two ? `${first} does ${ing(others[0].pick)}` : 'the others do theirs'}. Same start, same end.`];
      default:
        return room.lead ? (leads ? [`${others.length + 1} here,\n${what}`, 'They came.'] : [`Together,\n${what}`, `${nameOf(room.lead)?.name ?? 'The admin'} picked it, ${others.length + 1} are here.`]) : ['Ready\nwhen you are', `It’s ${what}.`];
    }
  })();
  const tip = room.own ? (me.pick && me.pick !== 'any' ? ACTIVITY[me.pick].tip : '') : room.activity ? ACTIVITY[room.activity].tip : '';
  const mayAsk = !room.lead || leads || room.asked; // in a group the admin asks
  const say = ((): string => {
    if (me.ready) return seconds === null ? `You said yes. Waiting for ${names(waiting)}.` : `Waiting for ${names(waiting)}. In ${seconds} it starts with everybody who said yes.`;
    if (seconds !== null) return `${names(yeses)} said yes. In ${seconds} it starts with everybody who said yes.`;
    if (yeses.length) return `${names(yeses)} said yes. Can we start?`;
    return leads ? 'Late ones can still hop in after the start.' : mayAsk ? 'Can we start?' : '';
  })();
  return (
    <>
      <Big text={seconds !== null ? 'Can we\nstart?' : big} height={130} />
      <p aria-live="polite">
        {seconds === null && why} {say}
      </p>
      <Strips on={strips} chosen={room.own ? null : room.activity} count={seconds} />
      {room.own && seconds !== null && <p className="d waiting">{seconds}</p>}
      {tip && <p className="fine tip">{tip}</p>}
      {me.ready ? (
        <p className="d waiting">You’re in</p>
      ) : mayAsk ? (
        <MainButton key={leads ? 'ask' : 'yes'} text={leads ? 'Can we start?' : 'Yes, start'} onPress={yes} />
      ) : (
        <p className="d waiting">{nameOf(room.lead)?.name ?? 'The admin'} asks when all are here</p>
      )}
      <div className="row links">{(!room.lead || leads) && <Link onPress={() => setAgain(room.round)}>Something else</Link>}</div>
    </>
  );
}

/** Whole seconds until a moment of the shared clock, or null. */
function useSeconds(to: number | null): number | null {
  const [, tick] = useState(0);
  useEffect(() => {
    if (to === null) return;
    const timer = setInterval(() => tick((n) => n + 1), 200);
    return () => clearInterval(timer);
  }, [to]);
  return to === null ? null : Math.max(1, Math.ceil((to - together.now()) / 1000));
}
