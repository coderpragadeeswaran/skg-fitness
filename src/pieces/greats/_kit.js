import { App } from '../../stage/app';
/* Shared by all 'words of the greats': the words, who said them, the way out, breaking a sentence where a person would breathe. */
App.greatKit = {
  /* What all ten share: the words (.q), who said it (.by) and the way out (.x). */
  css(id) {
    const v = '.v-greats-' + id;
    return `
${v}{overflow:hidden;cursor:pointer;color:var(--ink);-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
${v} .in{position:absolute;inset:0}
${v} .fill{position:absolute;inset:0}
${v} .q{margin:0;font-size:calc(var(--k)*var(--fs,28)*1px);font-weight:max(430,calc(var(--d-w)*.72));line-height:calc(var(--d-lh)*1.26);letter-spacing:calc(var(--d-ls)*.35)}
${v} .q .l{display:block;white-space:nowrap}
${v} .by{margin:0;font-size:15px;line-height:1.4;text-wrap:balance}
${v} .by b{display:block;font-size:16px}
${v} .x{position:absolute;right:12px;bottom:calc(8px + env(safe-area-inset-bottom));min-width:64px;min-height:44px;padding:0 12px;text-align:center;font-size:16px;font-weight:var(--t-b);text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:5px}
`;
  },
  /* A light and a dark colour of the theme that can always be read on each other. */
  tones(el, T) {
    const dark = T.scheme === 'dark';
    el.style.setProperty('--lite', dark ? 'var(--ink)' : 'color-mix(in srgb,var(--bg) 45%,rgb(255 255 255))');
    el.style.setProperty('--deep', dark ? 'color-mix(in srgb,var(--bg2) 70%,rgb(0 0 0))' : 'var(--ink)');
  },
  /* Cuts a sentence into lines of at most n letters, where a person would breathe. */
  lines(text, n) {
    const w = text.trim().split(/\s+/), best = [0], from = [0];
    const hangs = /^(a|an|the|to|of|is|are|was|am|my|your|that|at|in|on|it|you|i|and|but|just|don.t|not|get|one|bad|even|could|can|only)$/i;
    const opens = /^(but|and|because|that|even|when|if|just|then|over|happens)$/i;
    for (let j = 1; j <= w.length; j++) {
      best[j] = Infinity;
      for (let i = j - 1; i >= 0; i--) {
        const len = w.slice(i, j).join(' ').length;
        if (len > n && j - i > 1) break;
        const air = Math.max(0, (n - len) / n), last = j === w.length;
        let cost = best[i] + 18 + air * air * (last ? 40 : 100);
        if (j - i === 1 && w.length > 3) cost += 55;
        for (let m = i; m < j - 1; m++) cost += /[.;:!?]$/.test(w[m]) ? 90 : /,$/.test(w[m]) ? 30 : 0;
        if (!last) cost += /[.;:!?]$/.test(w[j - 1]) ? -70 : /,$/.test(w[j - 1]) ? -45 : hangs.test(w[j - 1]) ? 45 : opens.test(w[j]) ? -22 : 0;
        if (cost < best[j]) { best[j] = cost; from[j] = i; }
      }
    }
    const out = [];
    for (let j = w.length; j > 0; j = from[j]) out.unshift(w.slice(from[j], j).join(' '));
    out.cost = best[w.length];
    return out;
  },
  /* The two halves of a sentence. The first one must be true alone. */
  halves(text) {
    const w = text.trim().split(/\s+/), mid = text.length * .45;
    let at = 0, win = -Infinity, len = 0;
    for (let i = 1; i < w.length; i++) {
      len += w[i - 1].length + 1;
      const point = (/[.;:!?]$/.test(w[i - 1]) ? 60 : /,$/.test(w[i - 1]) ? 55 : /^(but|because)$/i.test(w[i]) ? 55 : /^(when|even|then|and|happens)$/i.test(w[i]) ? 35 : /^(a|the|to|of|is|my|but)$/i.test(w[i - 1]) ? -20 : 0) - Math.abs(len - mid) / text.length * 60;
      if (point > win) { win = point; at = i; }
    }
    return at ? [w.slice(0, at).join(' '), w.slice(at).join(' ')] : [text, ''];
  },
  /* Puts the words into el, as large as they fit into w x h, never larger than `big`. one(word, line) may dress a word. */
  words(el, text, w, h, big, one) {
    const cs = getComputedStyle(el), num = (k, d) => parseFloat(cs.getPropertyValue(k)) || d;
    const high = num('--k', 1) * num('--d-lh', .9) * 1.26, esc = App.esc;
    const all = [];
    for (let n = 8; n <= 44; n++) {
      const l = this.lines(text, n), wide = Math.max(...l.map((s) => s.length));
      all.push({ l, size: Math.min(big, w / (wide * .5), h / (l.length * high)) });
    }
    const most = Math.max(...all.map((a) => a.size));                    // large first, but a good break may cost a little size
    const pick = all.reduce((a, b) => (b.l.cost + (1 - b.size / most) * 420 < a.l.cost + (1 - a.size / most) * 420 ? b : a));
    let no = 0;
    el.innerHTML = pick.l.map((l, i) => `<span class="l">${l.split(' ').map((x) => (one ? one(esc(x), i, no++) : esc(x))).join(' ')}</span>`).join(' ');
    let s = pick.size;
    const set = () => el.style.setProperty('--fs', s.toFixed(1));
    for (set(); s > 13 && (el.scrollWidth > w + 1 || el.offsetHeight > h + 1); set()) s -= .7;
    return pick.l;
  },
  /* Who, where and when. */
  by(g) {
    const from = [g.where, g.when].filter(Boolean).join(', ');
    return `<p class="by t"><b>${App.esc(g.who)}</b>${App.esc(from.charAt(0).toUpperCase() + from.slice(1))}</p>`;
  },
  /* The page behind the words, and how it stands at this moment. */
  home: () => document.querySelector('.pg[data-scene=today]'),
  now: (el) => { const c = getComputedStyle(el); return { transform: c.transform, opacity: c.opacity }; },
  /* A movement that stays at its end. Without a first frame it starts where the thing is now. */
  move(ctx, el, frames, ms, easing, delay) {
    if (!el) return Promise.resolve();
    const f = Array.isArray(frames) ? frames : [Object.fromEntries(Object.keys(frames).map((k) => [k, getComputedStyle(el)[k] || 'none'])), frames];
    return ctx.anim(el, f, { duration: ms, easing: easing || 'io', delay: delay || 0, fill: 'both' }).finished.catch(() => {});
  },
  /* An empty place without its person: `at` = the point of the photo in the middle of the screen. */
  place(ctx, name, at, zoom) {
    const p = (App.photos || {})[name] || { w: 3, h: 2 }, k = Math.max(ctx.W / p.w, ctx.H / p.h) * zoom, w = p.w * k, h = p.h * k;
    const img = new Image();
    img.alt = '';
    img.src = ctx.img(name, 'bg');
    const put = (room, size, a) => Math.min(0, Math.max(room - size, room / 2 - a * size));
    img.style.cssText = `position:absolute;left:${put(ctx.W, w, at[0])}px;top:${put(ctx.H, h, at[1])}px;width:${w}px;height:${h}px`;
    return img;
  },
  /* Time to read: slow readers and second language readers first. */
  read: (text) => Math.min(8600, Math.max(4600, 2600 + 330 * text.split(/\s+/).length)),
  /* One layer with the visible way out. Tap, "Close" and the clock all end in the same leave(). */
  open(ctx, inner, leave) {
    const box = ctx.el(`<div class="in">${inner}<button type="button" class="x t">${ctx.esc(ctx.say('close', {}, 'Close'))}</button></div>`);
    this.tones(box, ctx.T);
    ctx.root.append(box);
    let gone = false;
    const go = () => {
      if (gone) return;
      gone = true;
      let shut = false;
      const end = () => { if (!shut) { shut = true; ctx.close(); } };
      if (ctx.reduced) { end(); return; }
      Promise.resolve(leave()).then(end, end);
      ctx.after(1500, end);
    };
    let down = [0, 0];
    ctx.on(ctx.root, 'pointerdown', (e) => { down = [e.clientX, e.clientY]; });
    ctx.on(ctx.root, 'click', (e) => { if (!e.detail || Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 14) go(); });   // a drag is not a tap
    return { box, go, $: (s) => box.querySelector(s), all: (s) => [...box.querySelectorAll(s)], stay: (ms) => ctx.after(ms, go), get gone() { return gone; } };
  }
};
