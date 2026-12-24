import { App } from '../../stage/app';
/* Page change "Through the 0": you fly into the 0 of 18:40. In its hole the next page is already there, first very small, then it is
   the whole screen. A page without a big time gets one: the time flies out of the round button towards you. */
(function () {
  const part = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
  const io = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);            // slow, fast, slow
  /** One clock for the whole change. p goes 0..1. A long frame slows it down a little, it never jumps. */
  const clock = (ctx, ms, draw) => new Promise((done) => {
    let p = 0, t0 = 0;
    ms = Math.min(800, ms * Math.min(1.15, Math.max(0.85, ctx.T.tempo || 1)));
    draw(0);
    ctx.raf((t, dt) => {
      t0 = t0 || t - 16;
      p = Math.min(1, Math.max(p + Math.min(dt, 34) / ms, (t - t0) / (ms * 1.25)));
      draw(p);
      if (p < 1) return true;
      done();
      return false;
    });
  });
  const add = (stage, code) => stage.appendChild(App.el(code));
  const STRETCH = { '50%': 'ultra-condensed', '62.5%': 'extra-condensed', '75%': 'condensed', '87.5%': 'semi-condensed', '112.5%': 'semi-expanded', '125%': 'expanded' };
  const known = new Map();                              // font -> hole of its 0, in parts of the letter size

  /** Draws a 0 on a small canvas and looks how big its hole is and where it sits. */
  function holeOf(c) {
    const font = `${c.fontStyle} ${c.fontWeight} ${STRETCH[c.fontStretch] || 'normal'} 120px ${c.fontFamily}`;
    if (known.has(font)) return known.get(font);
    let hole = { up: .36, rx: .1, ry: .2, asc: .95 };
    try {
      const cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }), S = 240;
      cv.width = cv.height = S;
      x.font = font;
      x.textAlign = 'center';
      x.fillText('0', S / 2, 180);
      const px = x.getImageData(0, 0, S, S).data, on = (i, j) => px[(Math.round(j) * S + Math.round(i)) * 4 + 3] > 120;
      const rows = [...Array(S).keys()].filter((j) => { for (let i = 0; i < S; i++) if (on(i, j)) return true; return false; });
      const mid = (rows[0] + rows[rows.length - 1]) / 2;
      // from outside in: first the wall, then the hole
      const wall = (go) => { let k = 0; while (k < S && !go(k)) k++; while (k < S && go(k)) k++; return k; };
      const l = wall((k) => on(k, mid)), r = S - wall((k) => on(S - 1 - k, mid));
      const col = l + (r - l) * (on((l + r) / 2, mid) ? .3 : .5);
      let t = wall((k) => on(col, k)), b = S - wall((k) => on(col, S - 1 - k));
      if (t >= b) {                                     // stencil letters are open at the top: take the thickness of the side wall
        let k = 0; while (k < S && !on(k, mid)) k++;
        t = rows[0] + l - k; b = rows[rows.length - 1] - l + k;
      }
      const asc = x.measureText('0').fontBoundingBoxAscent;
      if (r - l > 4 && b - t > 8) hole = { up: (180 - (t + b) / 2) / 120, rx: (r - l) / 240, ry: (b - t) / 240, asc: asc ? asc / 120 : .95 };
      known.set(font, hole);
    } catch (e) { /* the usual hole */ }
    return hole;
  }
  /** The hole of the last 0 in el, in px of the screen. */
  function find(el) {
    const walk = document.createTreeWalker(el, 4), r = document.createRange();
    let node = null, at = -1;
    while (walk.nextNode()) { const i = walk.currentNode.data.lastIndexOf('0'); if (i >= 0) { node = walk.currentNode; at = i; } }
    if (!node) return null;
    r.setStart(node, at); r.setEnd(node, at + 1);
    const b = r.getBoundingClientRect(), c = getComputedStyle(node.parentElement), size = parseFloat(c.fontSize) || 16, h = holeOf(c);
    return { x: b.left + b.width / 2, y: b.top + (h.asc - h.up) * size, rx: h.rx * size * .94, ry: h.ry * size * .94 };
  }

  App.add('transition', 'zero', {
    css: `.v-transition-zero .fly{position:absolute;left:0;top:0;z-index:2;white-space:nowrap;color:var(--ink);will-change:transform;pointer-events:none}
      .v-transition-zero .pg{will-change:transform}`,
    async run({ out, inn, dir, stage, ctx }) {
      const W = ctx.W, H = ctx.H, back = dir === 'back';
      const near = back ? inn : out, far = back ? out : inn;             // near = the page with the 0
      near.style.zIndex = 1; far.style.zIndex = 3;
      const time = [...near.querySelectorAll('[data-carry="time"]')].find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.top > 0 && r.bottom < H && r.right <= W + 2 && r.left > -2 && Math.abs(r.width - e.offsetWidth) < 4; });
      let hole = time && find(time), fly = null, small = 1;
      if (!hole || hole.ry < 9 || !(hole.rx > 0)) {                       // no big 0 here: the time itself comes flying
        const from = (time || document.querySelector('#bar [data-main]') || near).getBoundingClientRect();
        fly = add(stage, `<b class="d fly" aria-hidden="true">${ctx.digits(ctx.data.session.time)}</b>`);
        ctx.fit(fly, W * .86, H * .4);
        fly.style.left = (W - fly.offsetWidth) / 2 + 'px';
        fly.style.top = H * .36 + 'px';
        hole = find(fly) || { x: W / 2, y: H / 2, rx: 12, ry: 24 };
        small = Math.max(.08, Math.min(.4, 44 / (fly.offsetWidth || 300)));
        hole.from = [from.left + from.width / 2 + 14 * small, Math.min(H - 30, from.top + from.height / 2)];
      }
      // the hole ends as an ellipse that just covers the screen. Height and width have their own way: a 0 can be a narrow slit
      const full = H * .73 / hole.ry, r0 = hole.rx * small;
      (fly || near).style.transformOrigin = `${hole.x - (fly ? parseFloat(fly.style.left) : 0)}px ${hole.y - (fly ? parseFloat(fly.style.top) : 0)}px`;
      await clock(ctx, back ? 620 : 760, (t) => {
        const p = back ? 1 - t : t;
        const e = .82 * io(p) + .18 * p, s = small * (full / small) ** e;   // grows evenly, like walking up to a door
        // where the middle of the hole is now. The page may never show its own edge
        const free = (to, at, size) => { const d = (to - at) * (1 - 1 / s), max = (s - 1) * (to > at ? at : size - at); return at + Math.sign(d) * Math.min(Math.abs(d), Math.max(0, max)); };
        let x, y;
        if (fly) { const g = io(part(p, 0, .6)); x = hole.from[0] + (W / 2 - hole.from[0]) * g; y = hole.from[1] + (H / 2 - hole.from[1]) * g; }
        else { x = free(W / 2, hole.x, W); y = free(H / 2, hole.y, H); }
        (fly || near).style.transform = `translate3d(${x - hole.x}px,${y - hole.y}px,0) scale(${s})`;
        if (fly) near.style.transform = `scale(${1 + .16 * io(p)})`;
        const k = .84 + .16 * io(part(p, .15, 1));                        // the next page comes nearer too
        far.style.transform = `scale(${k})`;
        const rx = r0 * (W * .73 / r0) ** e ** 1.2;
        far.style.clipPath = `ellipse(${rx / k}px ${hole.ry * s / k}px at ${W / 2 + (x - W / 2) / k}px ${H / 2 + (y - H / 2) / k}px)`;
      });
    }
  });
})();
