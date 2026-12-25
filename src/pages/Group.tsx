import { useEffect, useState, type ReactNode } from 'react';
import { ACTIVITY, clock, ing, names, ORDER } from '../app/activity';
import { go } from '../app/nav';
import { today, useStore } from '../app/store';
import { addDays, dayName, dayOf } from '../app/week';
import { together, type Activity, type GroupView, type Plan } from '../together';
import type { Minutes } from '../workout/plan';
import { Length } from '../ui/Minutes';
import { Big, Link, MainButton, NameField, Toggle } from '../ui/parts';
import { linkTo, send } from './Room';

/** "Today, 19:00" in the time of this phone. */
export const whenIs = (at: number) => `${dayName(dayOf(new Date(at)), today())}, ${clock(at)}`.replace(/^./, (c) => c.toUpperCase());

/** A group: one admin, members, the next time. #/group/new makes one, #/group/K7PQM opens it. */
export function Group({ arg }: { arg: string }) {
  if (arg === 'new') return <Make />;
  return <Open key={arg} code={arg.toUpperCase()} />;
}

function Page({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="one group">
      <div className="row">
        <Link onPress={() => go('people')}>Back</Link>
        {right}
      </div>
      {children}
    </div>
  );
}

/** People you moved with, to tick. */
function Pals({ chosen, onChange, without = [] }: { chosen: string[]; onChange: (ids: string[]) => void; without?: string[] }) {
  const friends = useStore((s) => s.friends).filter((f) => f.id !== f.name && !without.includes(f.id));
  if (!friends.length) return null;
  return (
    <div className="togs">
      {friends.slice(0, 30).map((f) => (
        <Toggle key={f.id} on={chosen.includes(f.id)} onPress={() => onChange(chosen.includes(f.id) ? chosen.filter((x) => x !== f.id) : [...chosen, f.id])}>
          {f.name}
        </Toggle>
      ))}
    </div>
  );
}

function Make() {
  const name = useStore((s) => s.name);
  const friends = useStore((s) => s.friends).some((f) => f.id !== f.name);
  const [title, setTitle] = useState('');
  const [pals, setPals] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const make = async () => {
    try {
      const code = await together.group.create(title.trim() || 'Our group', name || 'Someone');
      if (pals.length) await together.group.invite(code, pals);
      go('group', code);
    } catch {
      setNote('No connection. Try again in a moment.');
    }
  };
  return (
    <Page>
      <Big text={'A group\nof your own'} height={130} />
      <p>You say when and what. The others say if they are in. Then all start on the same second.</p>
      <label className="line">
        <span>Its name</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={24} placeholder="Evening walkers" enterKeyHint="done" />
      </label>
      {!name && <NameField label="Your name, for them" />}
      {friends && (
        <>
          <p className="fine">Who gets an invite in the app?</p>
          <Pals chosen={pals} onChange={setPals} />
        </>
      )}
      <p className="fine">{friends ? 'New people come with a link, you get it in the next step.' : 'In the next step you get a link for your people.'}</p>
      <div className="space" />
      <p className="fine told" aria-live="polite">
        {note}
      </p>
      <MainButton text="Make the group" onPress={() => void make()} />
    </Page>
  );
}

function Open({ code }: { code: string }) {
  const [group, setGroup] = useState<GroupView | null | undefined>(undefined);
  const [planning, setPlanning] = useState(false);
  const [adding, setAdding] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [pals, setPals] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const { name, minutes, activity } = useStore();
  useEffect(() => together.group.watch(code, setGroup), [code]);

  if (group === undefined) return <Page>{null}</Page>;
  if (!group)
    return (
      <Page>
        <Big text={'No group\nhere'} height={150} />
        <p>Maybe a letter is missing in the link, or the group is gone.</p>
        <div className="space" />
        <MainButton text="Make a new one" onPress={() => go('group', 'new')} />
      </Page>
    );

  const { members, plan } = group;
  const admin = members.find((m) => m.admin);
  const inIt = members.filter((m) => m.joined);
  const leads = `${group.admin ? 'You lead' : `${admin?.name ?? 'Somebody'} leads`}. ${inIt.length === 1 ? 'One person so far.' : `${inIt.length} people.`}`;
  if (!group.joined)
    return (
      <Page>
        <Big text={group.name} height={110} />
        <p>
          {leads} {names(inIt.map((m) => m.name))} {inIt.length > 1 ? 'are' : 'is'} in it. The admin says when, you say if you’re in. Nobody can write to you here.
        </p>
        {!name && <NameField label="Your name, for them" />}
        <div className="space" />
        <MainButton text="Join the group" onPress={() => void together.group.join(code, useStore.getState().name || 'Someone')} />
        <div className="row links">
          <Link
            onPress={() => {
              void together.group.leave(code);
              go('people');
            }}
          >
            No, thanks
          </Link>
        </div>
      </Page>
    );

  const me = members.find((m) => m.me);
  const online = inIt.filter((m) => m.here && !m.me).map((m) => m.name);
  const calling = group.call && together.now() - group.call.at < 15 * 60_000 ? group.call : null;
  const call = async () => go('room', await together.group.call(code, plan?.activity ?? activity, plan?.minutes ?? minutes));
  const share = () => void send(`Join "${group.name}". We move together.`, linkTo('group', code)).then(setNote);

  if (planning) return <Planning was={plan} onClose={() => setPlanning(false)} onSay={(p) => (void together.group.plan(code, p), setPlanning(false))} />;
  return (
    <Page right={<Link onPress={share}>Link for new people</Link>}>
      <Big text={group.name} height={84} />
      <p>{leads}</p>
      {note && <p className="fine">{note}</p>}

      <section className="part card">
        {plan ? (
          <>
            <Big as="h2" text={whenIs(plan.at)} height={52} />
            <p>
              <b>
                {ing(plan.activity).replace(/^./, (c) => c.toUpperCase())}, {plan.minutes} minutes.
              </b>{' '}
              {plan.text}
            </p>
            <Answers members={inIt} />
            {!group.admin && (
              <div className="togs">
                <Toggle on={me?.coming === true} onPress={() => void together.group.coming(code, true)}>
                  I’m in
                </Toggle>
                <Toggle on={me?.coming === false} onPress={() => void together.group.coming(code, false)}>
                  Can’t this time
                </Toggle>
              </div>
            )}
          </>
        ) : (
          <p>{group.admin ? 'No time yet. Say when and what, everybody sees it when they open the app.' : 'No time yet. You see it here and when you open the app.'}</p>
        )}
        {group.admin && <Link onPress={() => setPlanning(true)}>{plan ? 'Another time' : 'Say a time'}</Link>}
      </section>

      {calling ? (
        <>
          <p>{group.admin ? 'You called them.' : `${admin?.name} calls everybody.`} The room is open.</p>
          <MainButton key="in" text="Go to the room" onPress={() => go('room', calling.room)} />
        </>
      ) : (
        group.admin && (
          <>
            <p className="fine">{online.length ? `${names(online, 4)} ${online.length > 1 ? 'have' : 'has'} the app open now.` : 'Nobody else has the app open right now. They see the call when they open it.'}</p>
            <MainButton key="call" text="Come now" onPress={() => void call()} />
          </>
        )
      )}

      <section className="part card">
        <Big as="h2" text="Who is in it" width={220} height={34} />
        <ul className="roomies">
          {members.map((m) => (
            <li key={m.id}>
              <span className="d">{m.me ? name || 'You' : m.name}</span>
              <span className="fine">
                {m.me ? 'you' : !m.joined ? 'invited' : m.here ? 'here now' : 'not here now'}
                {m.admin ? ', admin' : ''}{' '}
                {group.admin && !m.me && <Link onPress={() => void together.group.remove(code, m.id)}>Remove</Link>}
              </span>
            </li>
          ))}
        </ul>
        {group.admin &&
          (adding ? (
            <>
              <Pals chosen={pals} onChange={setPals} without={members.map((m) => m.id)} />
              {pals.length ? (
                <Link
                  onPress={() => {
                    void together.group.invite(code, pals);
                    setPals([]);
                    setAdding(false);
                  }}
                >
                  Invite {names(members.length ? useStore.getState().friends.filter((f) => pals.includes(f.id)).map((f) => f.name) : [], 3)}
                </Link>
              ) : (
                <p className="fine">Tick somebody you moved with before. New people come with the link at the top.</p>
              )}
            </>
          ) : (
            <Link onPress={() => setAdding(true)}>Invite people</Link>
          ))}
      </section>
      <div className="row links">
        {leaving ? (
          <>
            <span className="fine">{group.admin && inIt.length > 1 ? 'Somebody else becomes the admin then.' : 'Really leave?'}</span>
            <Link
              onPress={() => {
                void together.group.leave(code);
                go('people');
              }}
            >
              Yes, leave
            </Link>
          </>
        ) : (
          <Link onPress={() => setLeaving(true)}>Leave the group</Link>
        )}
      </div>
    </Page>
  );
}

function Answers({ members }: { members: GroupView['members'] }) {
  const list = (coming: boolean | null) => members.filter((m) => m.coming === coming).map((m) => (m.me ? 'you' : m.name));
  const [yes, no, open] = [list(true), list(false), list(null)];
  return (
    <p className="fine">
      In: {yes.length ? names(yes, 6) : 'nobody yet'}.{no.length ? ` Can’t: ${names(no, 4)}.` : ''}
      {open.length ? ` No answer yet: ${names(open, 4)}.` : ''}
    </p>
  );
}

/** The admin says when, what, how long, and one short line. */
function Planning({ was, onSay, onClose }: { was: Plan | null; onSay: (plan: { at: number; text: string; activity: Activity; minutes: Minutes }) => void; onClose: () => void }) {
  const soon = new Date(Date.now() + 60 * 60_000);
  const [day, setDay] = useState(dayOf(soon));
  const [time, setTime] = useState(`${String(soon.getHours()).padStart(2, '0')}:00`);
  const [what, setWhat] = useState<Activity>(was?.activity ?? 'walk');
  const [long, setLong] = useState<Minutes>(was?.minutes ?? 10);
  const [text, setText] = useState('');
  const at = new Date(`${day}T${time || '19:00'}`).getTime();
  const past = at < Date.now() - 60_000;
  return (
    <div className="one group">
      <div className="row">
        <Link onPress={onClose}>Back</Link>
        <Length now={long} onPick={setLong} />
      </div>
      <Big text={'When do\nwe move?'} height={130} />
      <div className="togs">
        {[0, 1, 2, 3].map((n) => {
          const d = addDays(today(), n);
          return (
            <Toggle key={d} on={d === day} onPress={() => setDay(d)}>
              {dayName(d, today()).replace(/^./, (c) => c.toUpperCase())}
            </Toggle>
          );
        })}
      </div>
      <label className="line">
        <span>At</span>
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      </label>
      <div className="togs">
        {ORDER.map((a) => (
          <Toggle key={a} on={a === what} onPress={() => setWhat(a)}>
            {ACTIVITY[a].name}
          </Toggle>
        ))}
      </div>
      <label className="line">
        <span>A word</span>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={90} placeholder="By the lake, bring water" enterKeyHint="done" />
      </label>
      <div className="space" />
      <p className="fine told">{past ? 'This time is over already.' : `${whenIs(at)}, ${ing(what)}, ${long} minutes. They see it when they open the app.`}</p>
      <MainButton key={String(past)} text="Tell the group" onPress={() => !past && onSay({ at, text, activity: what, minutes: long })} />
    </div>
  );
}
