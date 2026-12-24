import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { App } from '../stage';
import { go } from '../app/nav';
import { useStore } from '../app/store';
import { FAMILIES, versionsFor, type Family } from '../workout/moves';
import { BEAT } from '../workout/session';
import { speak } from '../workout/sound';
import { Big, Link, MainButton, useAwake } from '../ui/parts';

const TIMES = 5;
const TURN: Family[] = ['legs', 'push', 'reach'];

/** For days when ten minutes are too much: one move, five times, in one go. */
export function OneMove() {
  const { room, levels, log, muted } = useStore();
  const [at] = useState(log.length);
  const family = TURN[at % TURN.length];
  const list = versionsFor(family, room);
  const move = list[Math.min(levels[family] ?? 0, list.length - 1)] ?? FAMILIES.reach[0];
  const [left, setLeft] = useState(TIMES);
  const [round, setRound] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const start = useRef(0);
  useAwake();

  useLayoutEffect(() => {
    const ctx = App.makeCtx(canvas.current, 'onemove');
    ctx.fig(canvas.current, { motion: move.motion, t: (ms: number) => ((ms - start.current) / 1000 / BEAT) % 1 });
    return () => ctx.end();
  }, [move.motion]);

  useEffect(() => {
    start.current = performance.now() + 1400; // a moment to stand up
    setLeft(TIMES);
    if (!muted) speak(`${move.name}, five times. ${round ? '' : move.help}`);
    let n = TIMES;
    const timer = setInterval(() => {
      const done = Math.floor((performance.now() - start.current) / 1000 / BEAT);
      const now = Math.max(0, TIMES - Math.max(0, done));
      if (now === n) return;
      n = now;
      setLeft(now);
      if (!muted) speak(now ? String(now) : 'Done.');
      if (!now) clearInterval(timer);
    }, 100);
    return () => clearInterval(timer);
  }, [round]);

  const finished = left === 0;
  const count = (then: () => void) => {
    useStore.getState().finish({ minutes: 1, what: move.name + ', ' + TIMES * (round + 1), levels: {} });
    then();
  };
  return (
    <div className="one">
      <Link onPress={() => (finished || round ? count(() => go('today')) : go('today'))}>Back</Link>
      <Big text={finished ? 'That counts' : move.name} height={62} />
      <p style={{ minHeight: 44, marginTop: 6 }}>{finished ? 'Five is more than zero. Five more, or enough?' : move.help}</p>
      <div className="stand">
        <p className="d" aria-live="off" dangerouslySetInnerHTML={{ __html: App.digits(finished ? TIMES : left) }} />
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <div style={{ minHeight: 122, visibility: finished ? 'visible' : 'hidden' }}>
        <MainButton text="Done" onPress={() => count(() => go('today'))} />
        <Link onPress={() => setRound(round + 1)}>Five more</Link>
      </div>
    </div>
  );
}
