import { useEffect, useLayoutEffect, useRef, useState, type ComponentType } from 'react';
import './css/base.css';
import './css/app.css';
import './css/people.css';
import './css/hello.css';
import './css/wide.css';
import './css/lime.css';
import './css/cracks.css';
import { App as Stage, applyLook, lettersReady, startStage } from './app/bridge';
import { useNav, type PageName, type Place } from './app/nav';
import { useStore } from './app/store';
import { unlockSound } from './workout/sound';
import { Bar } from './ui/Bar';
import { More } from './ui/More';
import { Sparks } from './ui/Sparks';
import { Over, showLoad } from './ui/Over';
import { Landing } from './pages/Landing';
import { Today } from './pages/Today';
import { People } from './pages/People';
import { Room } from './pages/Room';
import { Wall } from './pages/Wall';
import { You } from './pages/You';
import { Settings } from './pages/Settings';
import { Workout } from './pages/Workout';
import { Done } from './pages/Done';
import { OneMove } from './pages/OneMove';
import { Ready } from './pages/Ready';
import { Start } from './pages/Start';
import { Group } from './pages/Group';
import { Streak } from './pages/Streak';
import { Hello } from './pages/Hello';
import { Live } from './pages/Live';
import { Notices } from './ui/Notices';
import { openInbox } from './app/inbox';

const PAGES: Record<PageName, ComponentType<{ arg: string }>> = {
  landing: Landing,
  hello: Hello,
  today: Today,
  people: People,
  room: Room,
  wall: Wall,
  you: You,
  settings: Settings,
  workout: Workout,
  done: Done,
  onemove: OneMove,
  ready: Ready,
  start: Start,
  group: Group,
  streak: Streak,
  live: Live,
};

startStage();
useStore.getState().visit();
openInbox();
// a new choice reaches the photo screens before React draws again
useStore.subscribe((s, old) => {
  if (s.choices !== old.choices) applyLook(s.choices);
  if (s.name !== old.name) Stage.me = s.name;
});
// phones only allow sound after a tap, so the first tap on any button wakes it up
document.addEventListener('click', function wake(e) {
  if (!(e.target as Element).closest('button')) return;
  unlockSound();
  document.removeEventListener('click', wake, true);
}, true);

export function App() {
  const lime = useStore((s) => !!Stage.themes[s.choices.theme]?.lime);
  const [ready, setReady] = useState(false); // the pages measure their big letters, so the letters come first
  useEffect(() => {
    void lettersReady().then(() => setReady(true));
    showLoad(useStore.getState().choices.load);
  }, []);
  return (
    <div id="app">
      {ready && <Pages />}
      {ready && lime && <Sparks />}
      {ready && <More />}
      <Bar />
      {ready && <Notices />}
      <Over />
      <p id="told" aria-live="polite" />
    </div>
  );
}

/** The page you see, and for a moment also the one you come from: the page change (src/pieces/transition) plays between the two. */
function Pages() {
  const place = useNav();
  const [old, setOld] = useState<Place | null>(null);
  const [now, setNow] = useState(place);
  if (place.n !== now.n) {
    setOld(now);
    setNow(place);
  }
  const stage = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!old) return;
    const box = stage.current!;
    const page = (n: number) => box.querySelector<HTMLElement>(`:scope > [data-n="${n}"]`)!;
    return change(box, page(old.n), page(now.n), now, () => setOld(null));
  }, [old, now]);
  return (
    <div id="stage" ref={stage}>
      {[old, now].map((p) => {
        if (!p) return null;
        const Page = PAGES[p.page];
        return (
          <section key={p.n} data-n={p.n} className="pg" data-scene={p.page} inert={p === old}>
            <Page arg={p.arg} />
          </section>
        );
      })}
    </div>
  );
}

/** Plays the chosen page change. Whatever happens, after 1.6 seconds the new page stands there, clean. */
function change(stage: HTMLElement, out: HTMLElement, inn: HTMLElement, to: Place, done: () => void) {
  const id = useStore.getState().choices.change;
  const ctx = Stage.makeCtx(stage, 'transition/' + id);
  let over = false;
  const finish = () => {
    if (over) return;
    over = true;
    stage.classList.remove('v-transition-' + id, 'changing', 'fwd', 'back');
    ctx.end();
    inn.removeAttribute('style');
    done();
  };
  if (Stage.reduced) {
    finish();
    return finish;
  }
  Stage.useCss('transition', id);
  stage.classList.add('v-transition-' + id, 'changing', to.dir);
  inn.style.visibility = 'hidden';
  // the pictures of the new page get a short moment, so nothing pops in while it moves
  const pictures = [...inn.querySelectorAll('img')].slice(0, 6).map((i) => i.decode().catch(() => {}));
  void Promise.race([Promise.all(pictures), new Promise((ok) => setTimeout(ok, 160))]).then(() => {
    if (over) return;
    inn.style.visibility = '';
    const run = Promise.resolve(Stage.version('transition', id).run({ out, inn, dir: to.dir, from: to.from, stage, ctx }));
    run.then(finish, (e) => {
      Stage.fail('transition/' + id, e);
      finish();
    });
  });
  const latest = setTimeout(finish, 1600);
  return () => {
    clearTimeout(latest);
    finish();
  };
}
