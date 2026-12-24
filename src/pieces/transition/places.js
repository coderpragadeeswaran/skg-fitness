import { App } from '../../stage/app';
/* Page change "Taking places": words and photos leave over the nearest edge. The people, the time and the button do not leave,
   they go to their places on the next page. Then the new scenery comes in from the edges. */
(function () {
  const part = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
  const io = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);            // slow, fast, slow
  const add = (stage, code) => stage.appendChild(App.el(code));
  const THING = '.live,.th-panel,.th-tag,.btn,.lnk,.d,.t,p,h1,h2,h3,li,a,button,canvas,img,svg,input,label';

  /** Takes a page apart: things = blocks that move alone, stay = marked parts that travel (people, time, button). */
  function apart(pg, W, H) {
    const things = [], stay = {};
    const seen = (el) => { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.right > 0 && r.left < W && r.bottom > 0 && r.top < H ? r : null; };
    const key = (el) => (el.dataset.person ? 'p-' + el.dataset.person : el.dataset.carry === 'time' ? 'time' : el.matches('.btn') ? 'btn' : '');
    const look = (el, deep) => {
      for (const k of el.children) {
        if (things.length > 26) return;
        const r = seen(k);
        if (!r) continue;
        if (k.matches('.card.off,.jamb')) continue;        // the wall keeps the next photo ready behind the edge
        if (k.matches('section.card')) { things.push({ el: k, r }); continue; }
        const name = key(k), inline = getComputedStyle(k).display === 'inline';
        if (name && !stay[name] && !inline) stay[name] = { el: k, r };
        else if (deep < 7 && k.querySelector('[data-person],[data-carry="time"],.btn')) look(k, deep + 1);
        else if (inline) continue;
        else if (k.matches(THING) || !k.children.length || deep > 5 || r.height < H * .12) things.push({ el: k, r });
        else look(k, deep + 1);
      }
    };
    look(pg, 0);
    return { things, stay };
  }
  /** The shortest way over the edge. Things as wide as the screen go to the given side. */
  function wayOut({ r }, W, H, side) {
    if (r.width > W * .85 && r.height > H * .4) return `translate3d(${side * (side < 0 ? r.right : W - r.left)}px,0,0)`;
    const d = [r.right, W - r.left, r.bottom, H - r.top], m = Math.min(...d), i = d.indexOf(m), go = m + 12;
    return `translate3d(${i < 2 ? (i ? go : -go) : 0}px,${i > 1 ? (i > 2 ? go : -go) : 0}px,0)`;
  }

  App.add('transition', 'places', {
    css: `.v-transition-places .pg{overflow:hidden}`,
    run({ out, inn, dir, stage, ctx }) {
      const W = ctx.W, H = ctx.H, back = dir === 'back', k = Math.min(1.1, Math.max(.85, ctx.T.tempo || 1)), side = back ? 1 : -1;
      const a = apart(out, W, H), b = apart(inn, W, H);
      out.style.zIndex = 1; inn.style.zIndex = 2;
      inn.style.background = 'transparent';             // both pages stand on the same ground while things move
      // back home the people go before the scenery comes, on the way there everything overlaps more
      const when = back ? { leave: 0, walk: 60, come: 250 } : { leave: 0, walk: 80, come: 230 };
      const move = (el, frames, delay, duration, easing, fill) => ctx.anim(el, frames, { delay: delay * k, duration: duration * k, easing, fill: fill || 'backwards', composite: 'add' });

      const pairs = Object.keys(a.stay).filter((n) => b.stay[n]).map((n) => [a.stay[n], b.stay[n]]);
      for (const n of Object.keys(a.stay)) if (!b.stay[n]) a.things.push(a.stay[n]);
      for (const n of Object.keys(b.stay)) if (!a.stay[n]) b.things.push(b.stay[n]);
      if (!pairs.length) {                              // nobody is on both pages: the biggest picture turns into the next one
        const big = (list) => list.filter((x) => x.el.matches('.live,img')).sort((x, y) => y.r.width * y.r.height - x.r.width * x.r.height)[0];
        const x = big(a.things), y = big(b.things);
        if (x && y) { pairs.push([x, y]); a.things.splice(a.things.indexOf(x), 1); b.things.splice(b.things.indexOf(y), 1); }
      }
      a.things.forEach((x, i) => move(x.el, [{ transform: 'translate3d(0,0,0)' }, { transform: wayOut(x, W, H, side) }], when.leave + Math.min(90, i * 11), x.r.width > W * .85 ? 330 : 230, x.r.width > W * .85 ? 'io' : 'drop', 'both'));
      pairs.forEach(([x, y], i) => {
        x.el.style.visibility = 'hidden';
        const s = Math.sqrt((x.r.width * x.r.height) / (y.r.width * y.r.height)) || 1;
        const dx = x.r.left + x.r.width / 2 - y.r.left - y.r.width / 2, dy = x.r.top + x.r.height / 2 - y.r.top - y.r.height / 2;
        move(y.el, [{ transform: `translate3d(${dx}px,${dy}px,0) scale(${s})` }, { transform: 'translate3d(0,0,0) scale(1)' }], when.walk + i * 34, 420, 'io');
      });
      b.things.forEach((x, i) => move(x.el, [{ transform: wayOut(x, W, H, -side) }, { transform: 'translate3d(0,0,0)' }], when.come + Math.min(110, i * 16), x.r.width > W * .85 ? 400 : 360, x.r.width > W * .85 ? 'io' : 'out'));
      // what is left of the old page (lines, plates) goes when most things have left
      ctx.anim(out, [{ opacity: 1 }, { opacity: 0 }], { delay: 190 * k, duration: 120 * k, easing: 'io', fill: 'both' });
      return new Promise((ok) => ctx.after(760 * k, ok));
    }
  });
})();
