/* What follows the mouse: a ball on elastic, a comet, sparkles, or fog on the photos that you can wipe away.
   The normal arrow always stays. Phones have no mouse, so nothing runs there. Everything is drawn on one canvas over the app,
   and the drawing rests as soon as the mouse rests. */
import { useStore } from './store';

export const hasMouse = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

interface Mouse {
  x: number;
  y: number;
  down: boolean;
  on: boolean; // inside the window
}
interface Follower {
  move?(m: Mouse, dx: number, dy: number): void;
  press?(m: Mouse): void;
  /** Draws one picture. seconds = time since the last one. false = nothing left to draw. */
  draw(pen: CanvasRenderingContext2D, m: Mouse, seconds: number): boolean;
}

const colour = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
/** A thin dark glow, so light things are seen on light photos too. */
const glow = (pen: CanvasRenderingContext2D) => Object.assign(pen, { shadowColor: 'rgb(0 0 0 / 0.45)', shadowBlur: 5 });

/** A ball hangs on an elastic band. It swings behind the mouse and comes to rest below it. */
function bob(): Follower {
  const LONG = 30, PULL = 190, BRAKE = 11, WEIGHT = 9;
  const ball = { x: -99, y: -99, vx: 0, vy: 0 };
  return {
    draw(pen, m, seconds) {
      if (ball.x < 0) Object.assign(ball, { x: m.x, y: m.y + LONG });
      // small steps keep the spring calm when a picture takes longer
      for (let left = Math.min(seconds, 0.05); left > 0; left -= 0.004) {
        const t = Math.min(left, 0.004);
        ball.vx += ((m.x - ball.x) * PULL - ball.vx * BRAKE) * t;
        ball.vy += ((m.y + LONG - ball.y) * PULL - ball.vy * BRAKE) * t;
        ball.x += ball.vx * t;
        ball.y += ball.vy * t;
      }
      const pop = colour('--pop');
      const far = Math.hypot(ball.x - m.x, ball.y - m.y);
      glow(pen);
      pen.strokeStyle = pop;
      pen.lineWidth = Math.max(1, 3 - far / 70); // a band gets thinner when you pull it
      pen.beginPath();
      pen.moveTo(m.x + 1, m.y + 3);
      pen.lineTo(ball.x, ball.y);
      pen.stroke();
      // the ball gets longer in the direction it flies
      const speed = Math.min(0.35, Math.hypot(ball.vx, ball.vy) / 4200);
      pen.save();
      pen.translate(ball.x, ball.y);
      pen.rotate(Math.atan2(ball.vy, ball.vx));
      pen.scale((1 + speed) * (m.down ? 1.35 : 1), (1 - speed) * (m.down ? 1.35 : 1));
      pen.fillStyle = pop;
      pen.beginPath();
      pen.arc(0, 0, WEIGHT, 0, 7);
      pen.fill();
      pen.restore();
      return Math.hypot(ball.vx, ball.vy) > 1 || Math.abs(far - LONG) > 0.5;
    },
  };
}

/** A tail of light, wide at the mouse and thin at the end. */
function comet(): Follower {
  const LIFE = 0.45;
  let tail: { x: number; y: number; age: number }[] = [];
  return {
    move: (m) => void tail.push({ x: m.x, y: m.y, age: 0 }),
    draw(pen, _m, seconds) {
      for (const p of tail) p.age += seconds;
      tail = tail.filter((p) => p.age < LIFE);
      if (tail.length < 2) return tail.length > 0;
      const pop = colour('--pop');
      pen.lineCap = 'round';
      // twice: a wide soft light, then the bright middle
      for (const [wide, strong] of [[20, 0.16], [7, 0.95]] as const)
        for (let i = 1; i < tail.length; i++) {
          const a = tail[i - 1], b = tail[i], life = 1 - b.age / LIFE;
          pen.globalAlpha = strong * life;
          pen.strokeStyle = pop;
          pen.lineWidth = wide * life + 0.5;
          pen.beginPath();
          pen.moveTo(a.x, a.y);
          pen.lineTo(b.x, b.y);
          pen.stroke();
        }
      const head = tail[tail.length - 1];
      glow(pen);
      pen.globalAlpha = 1 - head.age / LIFE;
      pen.fillStyle = '#fff';
      pen.beginPath();
      pen.arc(head.x, head.y, 4, 0, 7);
      pen.fill();
      return true;
    },
  };
}

/** Small stars fall out of the mouse. A press throws a handful. */
function sparkles(): Follower {
  let stars: { x: number; y: number; vx: number; vy: number; size: number; age: number; life: number; turn: number; white: boolean }[] = [];
  let way = 0;
  const add = (x: number, y: number, push: number) => {
    const a = Math.random() * 7;
    stars.push({ x, y, vx: Math.cos(a) * push, vy: Math.sin(a) * push, size: 4 + Math.random() * 7, age: 0, life: 0.5 + Math.random() * 0.5, turn: Math.random(), white: Math.random() < 0.4 });
  };
  return {
    move(m, dx, dy) {
      for (way += Math.hypot(dx, dy); way > 16; way -= 16) add(m.x + 4 + Math.random() * 8, m.y + 6 + Math.random() * 10, 18);
      if (stars.length > 90) stars = stars.slice(-90);
    },
    press(m) {
      for (let i = 0; i < 14; i++) add(m.x, m.y, 60 + Math.random() * 110);
    },
    draw(pen, _m, seconds) {
      const pop = colour('--pop');
      stars = stars.filter((s) => (s.age += seconds) < s.life);
      glow(pen);
      for (const s of stars) {
        s.vy += 130 * seconds;
        s.x += s.vx * seconds;
        s.y += s.vy * seconds;
        const r = s.size * Math.sin((Math.PI * s.age) / s.life); // grows, then goes
        pen.fillStyle = s.white ? '#fffdf5' : pop;
        pen.save();
        pen.translate(s.x, s.y);
        pen.rotate(s.turn + s.age);
        pen.beginPath();
        for (let i = 0; i < 4; i++) {
          pen.rotate(Math.PI / 2);
          pen.moveTo(r, 0);
          pen.quadraticCurveTo(r * 0.12, r * 0.12, 0, r);
          pen.lineTo(0, 0);
        }
        pen.fill();
        pen.restore();
      }
      return stars.length > 0;
    },
  };
}

/** Fog lies on the edges of the big photo, never on the words. The mouse wipes it away, slowly it comes back. */
function fog(): Follower {
  const SMALL = 0.25; // the fog is soft, so a small picture of it is enough
  let photo: Element | null = null;
  let size = '';
  const veil = document.createElement('canvas'); // the fog as it lies there
  const wiped = document.createElement('canvas'); // where the mouse was
  const now = document.createElement('canvas'); // veil without wiped
  let last: { x: number; y: number } | null = null;

  function lay(r: DOMRect) {
    for (const c of [veil, wiped, now]) Object.assign(c, { width: Math.ceil(r.width * SMALL), height: Math.ceil(r.height * SMALL) });
    const w = veil.width, h = veil.height, pen = veil.getContext('2d')!;
    const edge = (x0: number, y0: number, x1: number, y1: number, most: number) => {
      const g = pen.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, `rgb(238 240 240 / ${most})`);
      g.addColorStop(0.5, `rgb(238 240 240 / ${most * 0.55})`);
      g.addColorStop(1, 'rgb(238 240 240 / 0)');
      pen.fillStyle = g;
      pen.fillRect(0, 0, w, h);
    };
    edge(0, 0, w * 0.3, 0, 0.5);
    edge(w, 0, w * 0.6, 0, 0.6);
    edge(0, 0, 0, h * 0.25, 0.4);
    pen.globalCompositeOperation = 'destination-out';
    const low = pen.createLinearGradient(0, h * 0.45, 0, h * 0.8); // the photo ends softly, the fog before it
    low.addColorStop(0, 'rgb(0 0 0 / 0)');
    low.addColorStop(1, '#000');
    pen.fillStyle = low;
    pen.fillRect(0, 0, w, h);
    for (const word of photo!.closest('.pg, #over')?.querySelectorAll('.d, p, button') ?? []) {
      const b = word.getBoundingClientRect();
      if (!b.width) continue;
      pen.filter = 'blur(9px)';
      pen.fillStyle = '#000';
      pen.fillRect((b.left - r.left) * SMALL - 5, (b.top - r.top) * SMALL - 4, b.width * SMALL + 10, b.height * SMALL + 8);
    }
    pen.filter = 'none';
    pen.globalCompositeOperation = 'source-over';
  }
  const wipe = (x: number, y: number, wide: number) => {
    const pen = wiped.getContext('2d')!;
    Object.assign(pen, { lineCap: 'round', lineWidth: wide * SMALL });
    pen.beginPath();
    pen.moveTo((last ?? { x, y }).x * SMALL, (last ?? { x, y }).y * SMALL);
    pen.lineTo(x * SMALL + 0.01, y * SMALL);
    pen.stroke();
    last = { x, y };
  };
  return {
    press: (m) => {
      const r = photo?.getBoundingClientRect();
      if (r) wipe(m.x - r.left, m.y - r.top, 130);
    },
    draw(pen, m) {
      const under = [...document.querySelectorAll('.live')].reverse().find((e) => {
        const b = e.getBoundingClientRect();
        return m.x >= b.left && m.x <= b.right && m.y >= b.top && m.y <= b.bottom;
      });
      const r = under?.getBoundingClientRect();
      if (!under || !r || r.width < 200 || r.height < 200) {
        photo = null;
        return false;
      }
      const key = `${r.width}x${r.height}`;
      if (under !== photo || key !== size) {
        photo = under;
        size = key;
        last = null;
        lay(r);
      }
      if (m.on) wipe(m.x - r.left, m.y - r.top, 58);
      const back = wiped.getContext('2d')!;
      if (Math.random() < 0.2) {
        back.globalCompositeOperation = 'destination-out';
        back.fillStyle = 'rgb(0 0 0 / 0.035)';
        back.fillRect(0, 0, wiped.width, wiped.height);
        back.globalCompositeOperation = 'source-over';
      }
      const sum = now.getContext('2d')!;
      sum.globalCompositeOperation = 'copy';
      sum.drawImage(veil, 0, 0);
      sum.globalCompositeOperation = 'destination-out';
      sum.drawImage(wiped, 0, 0);
      pen.imageSmoothingQuality = 'high';
      pen.drawImage(now, r.left, r.top, r.width, r.height);
      return true;
    },
  };
}

const FOLLOWERS: Record<string, () => Follower> = { bob, comet, sparkles, fog };

/** Starts the one that is chosen in Settings and changes it when the choice changes. Called once. */
export function watchCursor() {
  if (!hasMouse() || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = Object.assign(document.createElement('canvas'), { className: 'cursor' });
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const pen = canvas.getContext('2d')!;
  const m: Mouse = { x: 0, y: 0, down: false, on: false };
  let follower: Follower | null = null;
  let frame = 0;
  let before = 0;

  const draw = (time: number) => {
    const sharp = Math.min(2, devicePixelRatio);
    const [w, h] = [Math.round(innerWidth * sharp), Math.round(innerHeight * sharp)];
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, w, h);
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    pen.save();
    const more = follower && m.on ? follower.draw(pen, m, before ? Math.min(0.1, (time - before) / 1000) : 0.016) : false;
    pen.restore();
    before = time;
    frame = more ? requestAnimationFrame(draw) : 0;
  };
  const wake = () => {
    if (frame || !follower) return;
    before = 0;
    frame = requestAnimationFrame(draw);
  };
  const choose = () => {
    follower = FOLLOWERS[useStore.getState().choices.cursor]?.() ?? null;
    pen.clearRect(0, 0, canvas.width, canvas.height);
  };
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const [dx, dy] = m.on ? [e.clientX - m.x, e.clientY - m.y] : [0, 0];
    Object.assign(m, { x: e.clientX, y: e.clientY, on: true });
    follower?.move?.(m, dx, dy);
    wake();
  }, { passive: true });
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return;
    m.down = true;
    follower?.press?.(m);
    wake();
  }, { passive: true });
  document.addEventListener('pointerup', () => { m.down = false; wake(); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { m.on = false; wake(); });
  useStore.subscribe((s, old) => {
    if (s.choices.cursor !== old.choices.cursor) choose();
  });
  choose();
}
