/* The first visit: a username, four quick answers, then up to five more that can be skipped. One thing on each screen, one tap for each.
   What is asked and what an answer changes: src/app/questions.ts. The page You opens one question alone: #/hello/days, #/hello/name.
   Only another level brings more: the question of that level, and what was skipped before. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { App } from '../stage';
import { go, goOn, invited } from '../app/nav';
import { afterLevel, more, must, someNumbers, type About, type Level, type Option } from '../app/questions';
import { useStore } from '../app/store';
import { NAME } from '../app/name';
import { together } from '../together';
import { cleanHandle, isHandle, reaches } from '../../convex/words';
import { Hero } from '../ui/Hero';
import { Link, MainButton } from '../ui/parts';

const BESIDE = { zoom: 1.4, pos: [1, 0.43] as [number, number] }; // on a wide window the runner of the first photo stands left of the name
const TAKES = 380; // ms in which the chosen strip fills the place
const WAY = { walk: 'pavement', run: 'track-shadow', ride: 'handlebar', home: 'on-the-mat' };
/** Which photo stands behind which question. After "what do you do" it follows the answer. */
const sceneOf = (id: string, a: About) =>
  ({ name: 'liked52', level: 'bowl', most: 'liked03', time: WAY[a.most ?? 'walk'], start: a.level === 'new' ? 'by-the-window' : 'push-up', beside: 'horizon', days: 'ridge', clothes: App.device === 'laptop' ? 'pavement' : 'long-shadow', quiet: 'liked85', words: 'big-sky' })[id] ?? 'peak';

export function Hello({ arg }: { arg: string }) {
  const { about, setup, answer, set } = useStore();
  const [onlyName] = useState(!arg && setup === 'name');
  const [asked, setAsked] = useState<string[]>([arg]); // when You opened one question
  const first = must(about);
  const all = [...first, ...more(about)];
  const ids: string[] = arg ? asked : onlyName ? ['name'] : ['name', ...all.map((q) => q.id)];
  const MUST = arg || onlyName ? 1 : first.length + 1; // with the username. The ones after it can be skipped
  const [i, setI] = useState(() => {
    const { handle, wish } = useStore.getState();
    if (arg || onlyName || (!handle && !wish) || about.level === undefined) return 0; // a username that is there already waits for a yes
    const open = first.findIndex((q) => about[q.id] === undefined); // the app was closed in between
    return open < 0 ? first.length : open + 1;
  });
  const [chosen, setChosen] = useState<string | null>(null);
  const id = ids[i];
  const question = all.find((q) => q.id === id);
  const optional = i >= MUST;

  const end = () => (arg ? go('you') : goOn());
  const next = () => {
    setChosen(null);
    if (!arg && i === MUST - 1) set({ setup: 'done' });
    // somebody waits in a room: the ones that can be skipped have time
    if (i === ids.length - 1 || (!arg && i === MUST - 1 && invited())) return end();
    setI(i + 1);
  };
  const later = useRef(next); // another level brings other questions, so "next" is the newest one
  later.current = next;
  const choose = (o: Option) => {
    if (chosen) return;
    setChosen(o.id);
    if (arg === 'level' && id === 'level' && o.id !== about.level) setAsked(['level', ...afterLevel({ ...about, level: o.id as Level })]);
    answer({ [id]: o.id });
    setTimeout(() => later.current(), App.reduced ? 0 : TAKES);
  };
  const welcome = !arg && i === 0; // the very first screen of the app: it also says what this is
  const back = i > 0 ? () => setI(i - 1) : arg ? () => go('you') : null;

  // the photo of the next question is there before it comes
  useEffect(() => {
    const after = ids[i + 1];
    if (!after) return;
    const { photo } = App.sceneList.find((s: { id: string }) => s.id === sceneOf(after, about));
    for (const part of App.photos[photo].cut ? ['bg', 'cut'] : ['bg']) new Image().src = App.img(photo, part);
  }, [ids[i + 1], about.most]);

  return (
    <div className={'ask ask-' + id + (welcome ? ' welcome' : '')}>
      <Photos scene={sceneOf(id, about)} words={question?.ask ?? 'What do they\ncall you?'} n={i} top={welcome ? 56 : 0} />
      <div className="ask-top">
        <div className="way" aria-hidden="true">
          {Array.from({ length: optional ? ids.length - MUST : MUST }, (_, k) => (
            <i key={k} className={k <= (optional ? i - MUST : i) ? 'gone' : ''} />
          ))}
        </div>
        <div className="row">
          {back ? <Link onPress={back}>Back</Link> : <b>{NAME}</b>}
          {optional && i < ids.length - 1 && <Link onPress={end}>{i === MUST ? 'Skip all of these' : 'Skip the rest'}</Link>}
        </div>
        {welcome && <p>Move with a friend, each your own way.{!onlyName && ' 5 quick questions first.'}</p>}
      </div>
      <div className="ask-low" key={i}>
        {!question ? (
          <Username onDone={next} />
        ) : (
          <>
            {question.line && <p className="ask-line">{question.line}</p>}
            {question.id === 'days' ? <Days options={question.options} start={about.days ?? []} onDone={(days) => (answer({ days }), next())} /> : <Answers options={question.options} mine={about[question.id] as string} chosen={chosen} onPick={choose} />}
            {optional && (
              <div className="row ask-skip">
                <Link onPress={next}>Skip</Link>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** The photo with the question behind the person. The next one comes up over the old one. */
function Photos({ scene, words, n, top }: { scene: string; words: string; n: number; top: number }) {
  const [list, setList] = useState([{ scene, words, n, top }]);
  const last = list[list.length - 1];
  if (last.n !== n || last.words !== words) setList([last, { scene, words, n, top }]);
  return (
    <>
      <h1 className="sr">{words}</h1>
      {list.map((p) => (
        <div key={p.n + p.words} className="ask-photo" aria-hidden="true">
          <Hero scene={p.scene} words={p.words} high={p.top ? 1 : 0.82} crop={p.top && App.device === 'laptop' ? BESIDE : undefined} top={p.top + (App.device === 'laptop' ? 92 : 64)} line={p.top ? 0.22 : 0.27} wide={0.5} />
        </div>
      ))}
    </>
  );
}

/** The answers as slanted strips, edge to edge. The chosen one takes all the room, and the next question comes. */
function Answers({ options, mine, chosen, onPick }: { options: Option[]; mine?: string; chosen: string | null; onPick: (o: Option) => void }) {
  const long = options.some((o) => o.small && o.text.length > 11); // then the small words go below
  return (
    <div className={'strips n' + options.length + (long ? ' long' : '') + (chosen ? ' one-left' : '')} role="group">
      {options.map((o, k) => (
        <button key={o.id} type="button" className={'strip' + (chosen === o.id ? ' won' : '')} style={{ background: `var(--c${k})`, animationDelay: `${120 + k * 55}ms` }} aria-pressed={mine === o.id} onClick={() => onPick(o)}>
          <span className="in">
            <span className="d">{o.text}</span>
            {o.small && <span className="small">{o.small}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}

/** Seven slices, as many as you like. */
function Days({ options, start, onDone }: { options: Option[]; start: number[]; onDone: (days: number[]) => void }) {
  const [days, setDays] = useState(start);
  return (
    <>
      <div className="week-slices" role="group" aria-label="Days of the week">
        {options.map((o, k) => {
          const day = Number(o.id);
          const on = days.includes(day);
          return (
            <button key={o.id} type="button" aria-pressed={on} style={{ ['--of' as string]: `var(--c${k % 4})`, animationDelay: `${100 + k * 40}ms` }} onClick={() => setDays(on ? days.filter((d) => d !== day) : [...days, day])}>
              <span className="d">{o.text}</span>
            </button>
          );
        })}
      </div>
      <div className="pad">
        <MainButton text={days.length ? 'These days' : 'Any day is fine'} onPress={() => onDone([...days].sort())} />
      </div>
    </>
  );
}

const SHOWN = 3;
/** A name and a number. The server says at once which ones nobody else has. No password: it is a name, not a login. */
function Username({ onDone }: { onDone: () => void }) {
  const { handle, name, set } = useStore();
  const [text, setText] = useState(name);
  const [typing, setTyping] = useState(false);
  const [free, setFree] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [taken, setTaken] = useState<string | null>(null); // the one that was tapped
  const [numbers, setNumbers] = useState(someNumbers);
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const word = cleanHandle(text).slice(0, 16);
  const own = /\p{N}$/u.test(word); // they wrote a number themselves
  const wishes = useMemo(() => {
    const bare = word.replace(/\p{N}+$/u, '');
    return [...(own ? [word] : handle && text === name ? [handle] : []), ...(bare ? numbers.map((n) => bare + n) : [])].filter((h, k, all) => isHandle(h) && all.indexOf(h) === k).slice(0, 10);
  }, [word, numbers]);

  useEffect(() => {
    if (word.length < 2) return setFree([]);
    let on = true;
    const timer = setTimeout(() => {
      together.free(wishes).then(
        (list) => {
          if (!on) return;
          setFree(list.slice(0, SHOWN));
          setNote(reaches(text) ? 'Others can read this, so better no phone number, mail or link.' : own && !list.includes(word) ? `${word} belongs to somebody already. These are free.` : '');
        },
        () => on && setFree(wishes.slice(0, SHOWN)), // no internet: it is asked for later
      );
    }, 160);
    return () => {
      on = false;
      clearTimeout(timer);
    };
  }, [wishes]);

  const take = async (h: string) => {
    if (taken) return;
    field.current?.blur(); // the keyboard goes before the next question comes
    setTaken(h);
    const called = text.replace(/[\s\d]+$/u, '').trim() || h;
    App.setName(called[0].toUpperCase() + called.slice(1));
    const wait = new Promise((ok) => setTimeout(ok, App.reduced ? 0 : TAKES));
    try {
      if (!(await together.claim(h, useStore.getState().name))) {
        setTaken(null);
        setNumbers(someNumbers());
        return setNote('Somebody was quicker. These are free.');
      }
      set({ handle: h, wish: '' });
    } catch {
      set({ wish: h });
    }
    await wait;
    onDone();
  };
  return (
    <div className={'ask-name' + (typing ? ' typing' : '') + (!typing && !word ? ' empty' : '')} ref={box}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          field.current!.blur();
        }}
      >
        <input ref={field} className="d" value={text} placeholder="Your name" aria-label="Your name" maxLength={16} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} onChange={(e) => setText(e.target.value)} />
      </form>
      <p className="ask-line" aria-live="polite">
        {note || (handle && free[0] === handle ? `${handle} is yours. Tap it to keep it, or take another one.` : free.length ? 'Tap the one you like. Friends find you with it.' : 'Your name and a number, like maya45. No password, no email.')}
      </p>
      {free.length > 0 && <Answers options={free.map((h) => ({ id: h, text: h }))} mine={handle} chosen={taken} onPick={(o) => void take(o.id)} />}
      {free.length > 0 && !taken && (
        <div className="row ask-skip">
          <Link onPress={() => setNumbers(someNumbers())}>Other numbers</Link>
        </div>
      )}
    </div>
  );
}
