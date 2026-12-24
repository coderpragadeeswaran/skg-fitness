import { App } from '../../stage/app';
/* Click "Pushed out": the new words come from the left as one block and push the old ones out of the row. The time is not replaced, it moves aside and stays. */
(function () {
  // helpers, the same text in every click version (so one file is enough)
  /** Places in the button in px. Layout numbers, so a moving page does not change them. */
  const size = (b) => {
    const f = b.querySelector('.face'), o = b.querySelector('.old'), n = b.querySelector('.new'), c = getComputedStyle(b);
    const s = { W: b.offsetWidth, H: b.offsetHeight, x: f.offsetLeft + o.offsetLeft, y: f.offsetTop + o.offsetTop, w: o.offsetWidth, h: o.offsetHeight, n: n.offsetWidth, l: parseFloat(c.paddingLeft) || 0, r: parseFloat(c.paddingRight) || 0 };
    s.cx = s.x + s.w / 2;                               // middle of the words
    s.cy = s.y + s.h / 2;
    return s;
  };
  const end = (list) => Promise.all(list.map((a) => a.finished.catch(() => {})));
  const buzz = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* no motor */ } };
  /** The travel curve as a function (for movements that are counted, not animated by css). */
  const io = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const GAP = 16;                                       // room between new words, line and time

  function build(b, ctx) {
    const s = size(b);
    const text = b.querySelector('.old').textContent;
    const time = s.W > 230 && (text.match(/ (\d{1,2}[:.]\d{2})$/) || [])[1] || '';   // only a time at the end can stay
    const rest = text.slice(0, text.length - time.length).trim();
    const front = b.querySelector('.fx-front');
    front.innerHTML = `<i class="cl"><span class="nw"></span><span class="rs"></span>${time ? '<i class="ln"></i><span class="tm"></span>' : ''}</i>`;
    front.setAttribute('aria-hidden', 'true');
    const g = (c) => front.querySelector(c), nw = g('.nw'), rs = g('.rs'), tm = g('.tm');
    // "See you at 18:40" pushes only "See you at": the time stands there already
    const next = b.querySelector('.new').textContent, twice = tm && next.endsWith(' ' + time);
    nw.textContent = twice ? next.slice(0, -time.length).trim() : next;
    rs.textContent = rest;
    if (tm) tm.textContent = time;
    const pad = Math.round(Math.min(s.l, 60) * .3), dx = pad;   // the clip box starts a little inside the shape
    const w = { n: nw.offsetWidth, r: rs.offsetWidth, t: tm ? tm.offsetWidth : 0 };
    const sp = tm ? Math.max(4, s.w - w.r - w.t) : 0;
    const m = b._slug = { w, sp, H: s.H, x: { r: s.x - dx, t: s.x - dx + w.r + sp } };
    const gap = twice ? sp / 2 : GAP;                    // GAP = room for the fine line
    const all = w.n + (tm ? gap * 2 + w.t : 0);
    m.on = { n: s.cx - dx - all / 2 };
    m.on.t = m.on.n + w.n + gap * 2;
    m.on.l = m.on.n + w.n + gap;
    if (twice) g('.ln').style.visibility = 'hidden';
    m.hit = Math.max(.15, Math.min(.8, (m.x.r + 9) / (m.on.n + w.n + 14)));   // when the new block touches the old one
    const c = g('.cl').style;
    c.left = pad + 'px'; c.right = Math.round(Math.min(s.r, 60) * .3) + 'px';
    for (const e of [nw, rs, tm, g('.ln')]) if (e) e.style.top = (e.className === 'ln' ? s.cy - 10 : s.y) + 'px';
    b.classList.add('set');
    paint(b, b.dataset.state === 'on');
  }
  const X = (x, y) => `translate3d(${x.toFixed(1)}px,${(y || 0).toFixed(1)}px,0)`;
  /** Where the blocks stand at p = 0 (old words) .. 1 (new words). */
  function row(m, p) {
    const x = -m.w.n - 14 + (m.on.n + m.w.n + 14) * p;  // the new block
    const push = Math.max(m.x.r, x + m.w.n + 5);        // it touches the old words and takes them along
    const hit = Math.max(0, (p - m.hit) / (1 - m.hit));
    const t = Math.max(m.x.t + (m.on.t - m.x.t) * io(hit), x + m.w.n + 5);
    return { n: X(x), r: X(push, m.H * .95 * Math.pow(hit, 1.3)), t: X(t) };
  }
  const parts = (b) => ({ n: b.querySelector('.nw'), r: b.querySelector('.rs'), t: b.querySelector('.tm') });
  function paint(b, on) {
    const m = b._slug, e = parts(b), a = row(m, on ? 1 : 0);
    for (const k in e) if (e[k]) e[k].style.transform = a[k];
    const ln = b.querySelector('.ln');
    if (ln) ln.style.left = m.on.l + 'px';
  }

  App.add('click', 'slug', {
    css: `
.v-click-slug.set .face .w{opacity:0}
.v-click-slug .cl{position:absolute;top:0;bottom:7px;overflow:hidden}
.v-click-slug .cl span{position:absolute;left:0;white-space:nowrap;font-style:normal}
.v-click-slug .cl .tm{font-variant-numeric:tabular-nums}
.v-click-slug .ln{position:absolute;width:2px;height:20px;background:currentColor;opacity:0;transform:scaleY(0);transition:transform 140ms var(--ans),opacity 60ms}
.v-click-slug[data-state="on"] .ln{opacity:.55;transform:none;transition-delay:220ms}
.v-click-slug .fx-front,.v-click-slug::before{transition:transform 80ms var(--ans)}
.v-click-slug.down .fx-front{transform:translateY(2px) scaleX(.96)}
.v-click-slug.down::before{transform:translateY(1px)}`,
    prepare: build,
    press(b) { b.classList.add('down'); },
    release(b) { b.classList.remove('down'); },
    commit(b, on, ctx) {
      b.classList.remove('down');
      const m = b._slug;
      if (!m) return Promise.resolve();
      if (on) buzz(8);
      const e = parts(b), f = { n: [], r: [], t: [] }, N = 20;
      for (let i = 0; i <= N; i++) { const a = row(m, io(on ? i / N : 1 - i / N)); for (const k in f) f[k].push({ transform: a[k] }); }
      paint(b, on);
      const list = [];
      for (const k in e) if (e[k]) list.push(ctx.anim(e[k], f[k], { duration: (on ? 280 : 240) * (ctx.T.tempo || 1), easing: 'linear' }));
      return end(list).then(() => { if (b._slug === m) paint(b, b.dataset.state === 'on'); });
    },
    state(b, on) { if (b._slug) paint(b, on); },
    clean(b) { b.classList.remove('set', 'down'); b._slug = null; }
  });
})();
