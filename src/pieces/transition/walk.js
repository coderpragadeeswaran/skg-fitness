import { App } from '../../stage/app';
/* Page change "Walk past them": you walk into the photo. The place comes nearer, the big words come faster, the person in front
   passes you at the side, and out of the end of the road comes the next page. On the way back you step backwards. */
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

  /** The biggest live photo that can be seen on a page. */
  function photoOf(pg, W, H) {
    let best = null, size = W * H * .12;
    for (const el of pg.querySelectorAll('.live')) {
      const r = el.getBoundingClientRect(), w = Math.min(W, r.right) - Math.max(0, r.left), h = Math.min(H, r.bottom) - Math.max(0, r.top);
      if (w > 0 && h > 0 && w * h > size) { size = w * h; best = { el, r }; }
    }
    return best;
  }
  /** Where the road ends in this photo, in px of the screen. */
  function roadEnd(pic, info) {
    const all = pic.el.querySelector('.lv-p, .lv') || pic.el, r = all.getBoundingClientRect();
    const v = info && (info.vanish || info.focus) || [.5, .45];
    const [x, y] = r.width > 20 ? [r.left + v[0] * r.width, r.top + v[1] * r.height] : [pic.r.left + pic.r.width / 2, pic.r.top + pic.r.height * .45];
    return [Math.min(App.W * .8, Math.max(App.W * .2, x)), Math.min(App.H * .72, Math.max(App.H * .2, y))];
  }

  App.add('transition', 'walk', {
    css: `.v-transition-walk .them{position:absolute;z-index:5;pointer-events:none;will-change:transform}
      .v-transition-walk .them .lv-f{position:absolute;inset:0;overflow:visible}
      .v-transition-walk .pg{will-change:transform,opacity}`,
    async run({ out, inn, dir, stage, ctx }) {
      const W = ctx.W, H = ctx.H, back = dir === 'back';
      const near = back ? inn : out, far = back ? out : inn;             // near = the page with the photo you walk into
      near.style.zIndex = 2; far.style.zIndex = 1;
      const pic = photoOf(near, W, H), info = pic && (ctx.photos || {})[pic.el.dataset.live];
      const end = pic ? roadEnd(pic, info) : [W / 2, H * .42], o = `${end[0]}px ${end[1]}px`;
      near.style.transformOrigin = far.style.transformOrigin = o;

      // the person walks in front of both pages: a copy of the cut-out, the real one is hidden meanwhile
      let them = null, side = -1, frame = [0, 0, 0, 0];
      const own = pic && [...pic.el.children].filter((k) => k.matches('.lv-f,.lv') && [...k.querySelectorAll('img'), k].some((i) => /_cutp?\./.test(App.nameOf(i.src)))).pop();
      if (own) {
        const r = pic.r, body = own.querySelector('img') || own, b = body.getBoundingClientRect();
        them = add(stage, `<div class="them" aria-hidden="true" style="left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px"></div>`);
        them.append(own.cloneNode(true));
        them.style.transformOrigin = `${end[0] - r.left}px ${end[1] - r.top}px`;
        const x = b.left + b.width / 2;
        side = Math.abs(x - end[0]) > 24 ? Math.sign(x - end[0]) : x < W / 2 ? -1 : 1;
        frame = [r.top, W - r.right, H - r.bottom, r.left].map((n) => Math.max(0, n));
        const was = own.style.visibility;
        own.style.visibility = 'hidden';
        ctx.off(() => { own.style.visibility = was; });
      }
      const ms = back ? 640 : 760;
      // the big words stand between the place and the person, so they come faster than the place
      for (const el of [...near.querySelectorAll('.d')].slice(0, 3)) {
        if (el.getBoundingClientRect().bottom < 0 || getComputedStyle(el).display === 'inline') continue;
        const f = [{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }];
        ctx.anim(el, back ? f.reverse() : f, { duration: ms, easing: 'io', composite: 'add', fill: 'both' });
      }
      await clock(ctx, ms, (t) => {
        const p = back ? 1 - t : t, e = io(p);
        near.style.transform = `scale(${1 + .75 * e})`;
        near.style.opacity = 1 - io(part(p, .36, .84));
        far.style.transform = `scale(${.88 + .12 * io(part(p, 0, .66))})`;
        if (!them) return;
        const s = 1 + 1.7 * e * e + .4 * e, go = part(p, .08, .9);
        them.style.transform = `translate3d(${side * go * go * W * 1.15}px,${go * go * H * .1}px,0) scale(${s})`;
        // the person steps out of the frame of the photo
        const open = part(p, 0, .3), cut = frame.map((n) => (n ? -(n + W) * open : -W));
        them.style.clipPath = open < 1 ? `inset(${cut.map((n) => n + 'px').join(' ')})` : 'none';
        them.style.visibility = p > .92 ? 'hidden' : '';
      });
    }
  });
})();
