import { App } from '../../stage/app';
/* The wall, what all ten versions share: one person at a time in one strong photo, their words big in it, the whole text below.
   App.wallKit.css(id, more)   css of the page; & = the page itself
   App.wallKit.deck(ctx, id, o) the walk from person to person. o:
     order [[post, scene, cut]]  end: scene of the last page  hint: word for the hand  axis 'x' | 'y'
     build(g)            draws the photo of a page and sets g.set(up, soft): how it looks before and after your touch
     flow(p, out, inn, d) the way to the next person, p 0..1 (sticks to the finger). g.put(node, styles) = undone by itself at the end
     takes(g, m) drag(g, m) drop(g, m)   a pull that belongs to the picture, not to the page change. m = { x, y, dx, dy, vx, vy }
     tap(g, x, y)        else: a touch lifts
   State (who was lifted, own posts, what was reported) stays while the app is open. */
App.wallKit = (() => {
  // the strongest words of every post, exactly as written
  const CUT = {
    p1: ['lost something\non the floor', 'watched for a while'], p2: ['That was\nmy day.', 'Only\nthe stretch.', 'one shoe on'], p3: ['It was nice,\nactually.'],
    p4: ['the man\ninside waved', 'I walked\nhome slowly'], p5: ['The sky was\ngetting light', 'with my tea', 'Ok, back in.'],
    p6: ['too many\nmangoes'], p7: ['My knee\nsaid no', 'did the\narm moves'], p8: ['Fourth\nfloor.', 'I took\nthe stairs']
  };
  /* Phone: photo point p stands on s, `part` of its width is seen, words in box b. s and b are parts of the free room above the text (0..1). hh = the photo ends there, the ground goes on in black */
  const L = (p, s, part, b, tone, more) => Object.assign({ p, s, part, b, tone: tone || 'light' }, more);
  const LOOK = {
    'low-sun': L([.5, .6], [.52, .92], .8, [.05, .02, .9, .5], 'dark'),
    'on-the-mat': L([.55, .5], [.5, .72], .36, [.05, 0, .9, .46]),
    'pavement': L([.46, .52], [.5, .62], .35, [.05, 0, .9, .4]),
    'bowl-close': L([.6, .43], [.72, .25], .43, [.05, .42, .78, .4], 'dark', { head: 'light' }),
    'ridge': L([.336, .786], [.42, .88], .36, [.05, .04, .9, .7], 'dark', { hh: 1.4 }),
    'open-road': L([.34, .655], [.46, .9], .31, [.05, .06, .9, .84], 'dark'),
    'sunday-room': L([.46, .38], [.5, .62], .35, [.05, 0, .9, .4]),
    'track-shadow': L([.46, .21], [.46, .24], .78, [.05, .1, .9, .6]),
    'forest-road': L([.35, .6], [.5, .7], .3, [.06, .1, .88, .5]),
    'liked10': L([.5, .57], [.5, .74], .9, [.05, 0, .9, .46]),
    'liked12': L([.5, .52], [.5, .78], .8, [.05, 0, .9, .46], 'dark'),
    'liked20': L([.55, .55], [.5, .7], .9, [.05, 0, .9, .36]),
    'liked23': L([.5, .45], [.5, .62], .5, [.05, 0, .9, .36]),
    'liked25': L([.52, .5], [.5, .72], .8, [.05, 0, .9, .4]),
    'liked32': L([.35, .6], [.42, .8], .75, [.05, 0, .9, .46], 'dark'),
    'liked35': L([.6, .74], [.55, .86], .9, [.05, 0, .9, .46], 'dark'),
    'liked72': L([.5, .55], [.5, .78], .4, [.05, 0, .9, .42]),
    'liked82': L([.53, .45], [.5, .58], .62, [.05, 0, .9, .4]),
  };
  const state = { up: {}, gone: {}, mine: [], at: {}, bag: {} };
  const clamp = (v, a, b) => Math.min(b === undefined ? 1 : b, Math.max(a || 0, v)), mix = (a, b, t) => a + (b - a) * t;
  const io = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

  const css = (id, more) => (`
&{overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;background:rgb(0,0,0)}
& .card{position:absolute;inset:0;overflow:hidden;background:rgb(0,0,0);color:var(--wlit)}
& .card.off{visibility:hidden;transform:translate(-400%,0)}
& .pic{position:absolute;left:0;top:0;width:100%;overflow:hidden}
& .dusk{position:absolute;inset:0;pointer-events:none}
& .foot{position:absolute;left:0;right:0;height:90px;pointer-events:none;background:linear-gradient(rgba(0,0,0,0),rgb(0,0,0))}
& .low{position:absolute;left:20px;right:20px;bottom:calc(var(--bar-h) + 14px)}
& .who{display:flex;align-items:center;gap:8px;font-size:15px;line-height:1.2;min-height:44px;margin-bottom:-6px}
& .who .sample{color:inherit;opacity:.8}
& .who .lnk,& .ask .lnk{margin-left:auto;font-size:14px;font-weight:var(--t-w);text-decoration-thickness:1px}
& .ask .lnk+.lnk{margin-left:4px;margin-right:-8px}
& .txt{font-size:17px;line-height:1.36;text-wrap:pretty;max-width:26em}
& .acts{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:12px;min-height:48px}
& .acts .lnk{padding:0 2px}
& .acts .btn{flex:none}
& .ask .lnk{min-width:44px;justify-content:center}
& .head{position:absolute;z-index:30;left:20px;right:20px;top:calc(4px + env(safe-area-inset-top));display:flex;justify-content:space-between;align-items:center;gap:16px;color:var(--wlit);pointer-events:none;transition:color 300ms}
& .head{text-shadow:0 0 12px rgba(0,0,0,.5)}
& .head.dark{color:var(--wdim);text-shadow:0 0 10px rgba(255,255,255,.95),0 0 4px rgba(255,255,255,.6)}
& .head.mix{color:rgb(255,255,255);text-shadow:none;mix-blend-mode:difference}
& .head p{font-size:16px;font-weight:var(--t-b);line-height:1.2}
& .head .lnk{pointer-events:auto;font-size:16px;flex:none}
& .hot{position:absolute;left:0;right:0;z-index:4;touch-action:none}
& .hot:focus-visible{outline-offset:-8px;outline-color:var(--wlit)}
& .pen{position:absolute;inset:0;z-index:40;background:rgba(0,0,0,.88);color:var(--wlit);padding:calc(56px + env(safe-area-inset-top)) 20px 20px;user-select:text;-webkit-user-select:text}
& .pen .d{margin:0 0 18px;white-space:nowrap}
& .pen textarea{display:block;width:100%;resize:none;font-size:18px;line-height:1.35;background:none;border:0;color:var(--ink);user-select:text;-webkit-user-select:text;outline:none}
& .pen .pics{display:flex;gap:10px;overflow-x:auto;margin:14px -20px 0;padding:4px 20px;scrollbar-width:none}
& .pen .pics button{flex:none;width:64px;height:84px;overflow:hidden;clip-path:polygon(0 0,100% 6%,100% 100%,0 94%);opacity:.6}
& .pen .pics button[aria-checked=true]{opacity:1;outline:3px solid var(--wlit);outline-offset:-3px;width:84px}
& .pen .pics img{width:100%;height:100%;object-fit:cover}
& .pen .row{display:flex;align-items:center;gap:26px;margin-top:16px}
@media(max-height:620px){& .txt{font-size:17px;line-height:1.26}& .low{bottom:calc(var(--bar-h) + 6px)}& .acts{margin-top:6px}& .who{margin-bottom:-10px}}
@media(min-width:800px){& .low{left:44px;right:auto;width:400px;bottom:calc(max(var(--bar-h),16px) + 20px)}& .low.r{left:auto;right:44px}& .txt{font-size:18px}& .head{left:44px;right:44px;top:16px}& .pen>*{max-width:640px;margin-left:auto;margin-right:auto}& .pen{padding-top:110px}}
` + (more || '')).replace(/&/g, '.v-wall-' + id);

  /** The theme's most colourful light: for a word you touched, for lamps. */
  const hot = (ctx) => { const T = ctx.T, rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, full = (h) => { const c = rgb(h), a = Math.max(...c), b = Math.min(...c); return a < 60 ? 0 : (a - b) / a * Math.min(1, a / 150); };
    const best = [T.pop, T.alt, T.ink2, T.altInk, T.ink, T.bg, T.bg2].filter((c) => /^#\w{6}$/.test(c || '')).sort((x, y) => full(y) - full(x))[0]; if (!best || full(best) < .42) return ctx.kit.tones(ctx).lit;
    const c = rgb(best), m = 255 / Math.max(...c); return '#' + c.map((v) => Math.round(Math.max(v * m, 46)).toString(16).padStart(2, '0')).join(''); };
  /** First words of an own post. */
  const short = (text) => { const w = text.trim().split(/\s+/), end = w.findIndex((x) => /[.?!,]$/.test(x)); return w.slice(0, end >= 0 && end < 5 ? end + 1 : 4).join(' '); };

  function deck(ctx, id, o) {
    const kit = ctx.kit, root = ctx.root, lap = ctx.device === 'laptop', W = ctx.W, bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')) || (lap ? 0 : 88);
    const H = ctx.H - bar, top = lap ? 64 : 50 + (o.top || 0), tone = kit.tones(ctx), sceneOf = (sid) => App.sceneList.find((s) => s.id === sid), axis = o.axis || 'x';
    root.style.setProperty('--wlit', tone.lit); root.style.setProperty('--wdim', tone.dim);
    const D = { ctx, W, H, top, tone, lap, state, at: 0 }, pages = new Map();
    const postOf = (pid) => ctx.data.posts.find((p) => p.id === pid);

    const list = () => {
      // samples stand here until somebody real has written
      const l = o.order.map(([pid, sid, n]) => { const p = postOf(pid); return p && { id: pid, who: p.who, city: p.city, text: p.text, cut: (CUT[pid] || [short(p.text)])[n || 0], scene: sid }; }).filter((x) => x && !state.gone[x.id]);
      for (const p of ctx.data.posts.filter((x) => !x.sample && !state.gone[x.id] && !state.mine.some((m) => m.text === x.text))) {
        const free = Object.keys(LOOK).filter((k) => !l.length || l[l.length - 1].scene !== k), n = [...p.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
        l.push({ ...p, cut: short(p.text), scene: LOOK[p.scene] ? p.scene : free[n % free.length], real: true });   // the photo they picked
      }
      for (const m of state.mine) { if (state.gone[m.id]) continue; const i = l.findIndex((x) => x.id === m.after); l.splice(i < 0 ? 0 : i, 0, Object.assign({}, m, { mine: true })); }
      l.push({ id: 'end', end: true, cut: ctx.data.morePosts ? 'You’re all\ncaught up.\nMore?' : ctx.say('wall.end'), scene: o.end || 'liked20' });
      return l;
    };
    let items = list();
    D.items = () => items;
    const found = items.findIndex((x) => x.id === state.at[id]); D.at = found < 0 ? 0 : found;

    // the row on top: what your hand can do here, and a place for your own words
    const head = ctx.el('<div class="head"><p aria-live="polite"></p></div>'), hint = head.firstElementChild;
    head.append(ctx.link('Write yours', () => write()));
    const say = (text) => { hint.textContent = text; }, seen = () => { const l = ctx.me && ctx.me.length < 10 ? ['They’ll see it, ' + ctx.me, 'Sent. They’ll see it', 'Gotcha, ' + ctx.me] : ['They’ll see it', 'Sent. They’ll see it', 'Gotcha']; return l[D.at % 3]; };
    const label = (g) => { const it = g.it; head.classList.toggle('dark', !!g.darkTop); head.classList.toggle('mix', !!g.mixTop); head.lastElementChild.hidden = !!it.end;
      say(it.end ? '' : it.mine ? 'Yours is up' : state.up[it.id] ? seen() : o.hint); };

    // ---- one page
    function make(it) {
      const g = { it, W, D, moved: new Set(), el: ctx.el('<section class="card off"><div class="pic"></div><div class="foot"></div><div class="dusk"></div><div class="low"></div></section>') };
      const [host, foot, dusk, low] = g.el.children;
      Object.assign(g, { host, foot, dusk, low, put(n, st) { g.moved.add(n); Object.assign(n.style, st); } });
      const s = g.s = sceneOf(it.scene), look = LOOK[it.scene];
      if (it.end) {
        low.innerHTML = '<div class="acts"></div>';
        low.firstElementChild.append(ctx.link('Back to the first one', () => jump(0)), ctx.data.morePosts ? ctx.btn({ text: 'More', act: more, small: true }) : ctx.link('Write yours', () => write()));
      } else {
        low.innerHTML = `<div class="who"><span><b>${ctx.esc(it.who)}</b>${it.when ? ', ' + it.when : it.city ? ', ' + ctx.esc(it.city) : ''}${it.near ? '. You know each other' : ''}</span>${it.mine || it.real ? '' : '<span class="sample">sample</span>'}</div><p class="txt">${ctx.esc(it.text)}</p><div class="acts"></div>`;
        const who = low.firstElementChild, acts = low.lastElementChild;
        const asked = () => {
          const q = ctx.el(`<div class="who ask" role="group"><span>${ctx.esc(it.mine ? 'Take yours down?' : ctx.say('wall.report.ask'))}</span></div>`), back = ctx.link('No', () => q.replaceWith(who));
          q.append(ctx.link('Yes', () => { state.gone[it.id] = 1; if (App.onWall) App.onWall(it.mine ? 'takeDown' : 'report', it); ctx.told(ctx.say('wall.report.done')); leave(); if (!it.mine) ctx.after(60, () => say(ctx.say('wall.report.done'))); }), back);
          who.replaceWith(q); back.focus({ preventScroll: true });
        };
        who.append(ctx.link(it.mine ? 'Take it down' : ctx.say('wall.report'), asked));
        if (!it.mine) acts.append(ctx.btn({ text: ctx.say('wall.move'), act: () => App.onWall('move', it), small: true })); acts.append(ctx.link('Next', () => D.go(1)));
        if (!it.mine) { g.hot = ctx.el(`<button type="button" class="hot" aria-label="${ctx.esc(ctx.say('wall.cheer') + ', ' + it.who)}"></button>`); g.el.append(g.hot); ctx.on(g.hot, 'click', (e) => { if (!e.detail && !state.up[it.id]) D.lift(g); }); }
      }
      if (lap && (o.side || (s.laptop.small.x > .5 ? 'r' : 'l')) === 'r') low.classList.add('r');
      root.insertBefore(g.el, head);
      // the free room above the text
      const lowH = low.offsetHeight || 190; g.top = top; g.floor = lap ? H - 28 : H - 14 - lowH; g.lowTop = H - 14 - lowH;
      const R = g.floor - top; g.y = (v) => top + v * R; g.R = R;
      const hh = g.hh = lap ? ctx.H : Math.round(Math.min(H + 26, it.end ? 1e4 : o.hh ? o.hh(D) : top + R * ((look && look.hh) || 1.36)));
      host.style.height = hh + 'px'; foot.style.top = hh - 89 + 'px'; foot.hidden = lap || hh >= H;
      const a = clamp((g.lowTop - 70) / ctx.H * 100, 20, 80), dark = (x) => `rgba(0,0,0,${x})`;
      dusk.style.background = lap ? `radial-gradient(760px 520px at ${low.classList.contains('r') ? 100 : 0}% 100%,${dark(.82)},${dark(.62)} 45%,${dark(0)})` :
        `linear-gradient(${dark(0)} ${a - 6}%,${dark(.5)} ${a + 5}%,${dark(.8)} ${a + 13}%,${dark(1)} ${hh / ctx.H * 100 - .5}%)`;
      /** The photo with the words in it. more: options of kit.picture, box in px of the page */
      g.picture = (text, more) => {
        const m = Object.assign({}, more), v = lap ? s.laptop : null, k = lap || !look ? { zoom: (v || s.phone).zoom, pos: (v || s.phone).pos } : kit.aim(s.photo, W, hh, { p: look.p, s: [look.s[0], g.y(look.s[1]) / hh], part: look.part });
        const t = lap ? s.laptop.text : null, b = m.box || (t ? [t.x * W, Math.max(top + 26, t.y * hh), t.w * W, t.h * hh] : [look.b[0] * W, g.y(look.b[1]), look.b[2] * W * .95, look.b[3] * R]);
        if (lap && !m.box) {                                // laptop: the words give way to the text
          const x = low.classList.contains('r') ? W - 444 : 44, end = b[0] < x + 420 && b[0] + b[2] > x - 20 ? g.lowTop - 14 : H - 18;
          if (b[1] + b[3] > end) { b[1] = clamp(end - Math.min(b[3], H * .5), top, b[1]); b[3] = end - b[1]; }
        }
        g.box = b; g.tone = m.tone || (lap ? s.laptop.tone : look.tone);
        g.pic = kit.picture(ctx, host, s, text === undefined ? it.cut : text, Object.assign({ device: ctx.device, W, H: hh, tone: g.tone }, k, m, { box: { x: b[0] / W, y: b[1] / hh, w: b[2] / W, h: b[3] / hh, at: m.at, align: m.align || (t && t.align) || 'left' } }));
        g.pic.over.style.background = 'none'; g.pic.big.style.paddingBottom = '.24em'; g.pic.big.style.paddingRight = '.06em'; g.live = g.pic.live; g.th = (g.pic.big.offsetHeight || 150) - (parseFloat(g.pic.big.style.fontSize) || 60) * .24; g.darkTop = g.tone === 'dark' && !(look && look.head && !lap); g.mixTop = !lap && look && look.head === 'mix';
        return g.pic;
      };
      if (g.hot) Object.assign(g.hot.style, { top: top + 'px', height: Math.max(60, (lap ? g.lowTop : g.floor) - top - 6) + 'px' });
      g.set = () => {};
      (it.end && o.last || !it.end && !it.mine && (!it.real || !o.only || o.only.includes(it.scene)) && o.build || o.plain || ((x) => x.picture()))(g);
      if (g.hot) g.set(!!state.up[it.id], false);
      return g;
    }
    const page = (i) => { const it = items[i]; if (!it) return null; let g = pages.get(it.id); if (!g) { g = make(it); pages.set(it.id, g); } return g; };
    const drop = (g) => { if (g.live) g.live.stop(); if (g.end) g.end(); g.el.remove(); pages.delete(g.it.id); };
    const clean = (g) => { for (const n of g.moved) for (const k of ['transform', 'opacity', 'clipPath', 'maskImage', 'webkitMaskImage', 'zIndex']) n.style[k] = ''; g.moved.clear(); };
    D.page = page; D.now = () => page(D.at); D.set = (i) => { D.at = i; rest(); };

    /** This page stands. Neighbours get ready behind it. */
    function rest(first) {
      const g = page(D.at);
      for (const q of pages.values()) { clean(q); q.el.classList.toggle('off', q !== g); }
      state.at[id] = g.it.id; label(g);
      if (o.rest) o.rest(D, g);
      ctx.after(first ? 900 : 260, () => { if (run || D.held) return; for (const q of [...pages.values()]) { const i = items.indexOf(q.it); if (i < 0 || Math.abs(i - D.at) > 1) drop(q); } page(D.at + 1); if (!first) page(D.at - 1); if (o.near) o.near(D); });
    }

    // ---- the way to the next one: p follows the finger, then runs out by itself
    let run = 0, p = 0, d = 1, tick = 0;
    const draw = () => { const a = page(D.at), b = page(D.at + d); if (!b) return; b.el.classList.remove('off');
      if (!o.keepLow) { a.put(a.low, { opacity: 1 - ease(0, .35, p) }); b.put(b.low, { opacity: ease(.6, 1, p) }); a.put(a.dusk, { opacity: 1 - .85 * ease(.04, .4, p) }); b.put(b.dusk, { opacity: .15 + .85 * ease(.6, 1, p) }); }
      o.flow(p, a, b, d); };
    const arrive = (to) => { run = 0; if (to) D.at += d; p = 0; rest(); };
    const run2 = (to, ms) => {
      const from = p, n = run = ++tick, t0 = performance.now();
      if (ctx.reduced || ms < 1) { arrive(to); return; }
      ctx.raf(() => { if (run !== n) return false; const t = clamp((performance.now() - t0) / ms); p = mix(from, to, from > .02 && from < .98 ? 1 - Math.pow(1 - t, 3) : io(t)); draw(); if (t === 1) { arrive(to); return false; } });
    };
    D.go = (dir) => { if (o.go && o.go(D, dir)) return; if (run || !items[D.at + dir]) return; if (o.leave) o.leave(D, D.now()); d = dir; p = 0; page(D.at + d); run2(1, o.ms || 760); };
    const jump = (i) => { if (run) return; items = list(); for (const g of [...pages.values()]) if (g !== page(D.at)) drop(g);
      const old = page(D.at); D.at = i; state.at[id] = items[i].id; drop(old); rest(true); page(i).el.animate && ctx.anim(page(i).el, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); };
    /** The next ten posts. They go on where the end was. */
    const more = () => { const last = items.length - 1; Promise.resolve(App.onWall('more')).then(() => { if (!ctx.alive) return; items = list(); jump(Math.min(last, items.length - 1)); }, () => say('No connection right now')); };
    /** After a report the picture goes and the next one is there. */
    const leave = () => { const it = page(D.at).it; if (!items[D.at + 1]) return; const go = o.flow && !o.go; if (go) { d = 1; p = 0; run2(1, 600); ctx.after(ctx.reduced ? 30 : 700, gone); } else gone();
      function gone() { const cur = go ? items[D.at] : items[D.at + 1]; items = list(); D.at = Math.max(0, items.findIndex((x) => x.id === cur.id)); const g = pages.get(it.id); if (g) drop(g); rest(); } };

    D.lift = (g, x, y) => { if (!g.hot || state.up[g.it.id]) return; state.up[g.it.id] = 1; if (App.onWall) App.onWall('cheer', g.it); g.set(true, !ctx.reduced, x, y); say(seen()); };
    D.say = say; D.label = label;

    // ---- the hand
    let h = null;
    const at = (e) => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    ctx.on(root, 'pointerdown', (e) => {
      if (h || e.button || e.target.closest('.pen,.lnk,.btn')) return;
      const [x, y] = at(e); h = { n: e.pointerId, x0: x, y0: y, x, y, dx: 0, dy: 0, vx: 0, vy: 0, t: e.timeStamp, hot: !!e.target.closest('.hot') }; D.held = true;
      if (o.down && h.hot && !run) o.down(page(D.at), h);
    });
    ctx.on(window, 'pointermove', (e) => {
      if (!h || e.pointerId !== h.n) return;
      const [x, y] = at(e), dt = Math.max(1, e.timeStamp - h.t); h.vx = .5 * h.vx + .5 * (x - h.x) / dt; h.vy = .5 * h.vy + .5 * (y - h.y) / dt; h.x = x; h.y = y; h.t = e.timeStamp; h.dx = x - h.x0; h.dy = y - h.y0;
      if (!h.way) {
        if (Math.hypot(h.dx, h.dy) < 8) return;
        const g = page(D.at);
        h.way = h.hot && !run && o.takes && o.takes(g, h) ? 'own' : 'page';
        if (h.way === 'page' && !o.move) { if (run) { h.way = 'no'; return; } const v = axis === 'x' ? h.dx : h.dy; d = v < 0 ? 1 : -1; if (o.leave) o.leave(D, g); }
        h.mx = h.dx; h.my = h.dy;
      }
      if (h.way === 'own') { o.drag(page(D.at), h); return; }
      if (h.way !== 'page') return;
      if (o.move) { o.move(D, h, 'move'); return; }
      const v = axis === 'x' ? h.dx - h.mx : h.dy - h.my, size = axis === 'x' ? W : H, there = items[D.at + d];
      p = clamp(-v * d / size, 0, there ? 1 : .001); if (there) draw();
    });
    const up = (e) => {
      if (!h || e.pointerId !== h.n) return; const m = h, g = page(D.at); h = null; D.held = false;
      if (!m.way) { if (e.type === 'pointerup' && m.hot && !run) (o.tap || D.lift)(g, m.x, m.y); return; }
      if (m.way === 'own') { o.drop(g, m); return; }
      if (m.way !== 'page') return;
      if (o.move) { o.move(D, m, 'end'); return; }
      if (!items[D.at + d]) { p = 0; clean(g); return; }
      const v = -(axis === 'x' ? m.vx : m.vy) * d, to = e.type === 'pointerup' && (p > .32 || v > .35) && v > -.2 ? 1 : 0; run2(to, clamp(Math.abs(to - p) * 700, 220, 620));
    };
    ctx.on(window, 'pointerup', up); ctx.on(window, 'pointercancel', up);
    let wheel = 0;
    ctx.on(root, 'wheel', (e) => { const v = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, now = performance.now(); if (e.target.closest('.pen') || now - wheel < 700 || Math.abs(v) < 12) return; wheel = now; D.go(v > 0 ? 1 : -1); }, { passive: true });
    ctx.on(document, 'keydown', (e) => { if (e.target.closest && e.target.closest('.pen')) { if (e.key === 'Escape') shut(true); return; } if (e.key === 'ArrowRight' || e.key === 'ArrowDown') D.go(1); if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') D.go(-1); });

    // ---- your own words stand there at once, like the others
    let pen = null;
    const shut = (back) => { if (pen) { pen.remove(); pen = null; if (back) head.lastElementChild.focus({ preventScroll: true }); } };
    function write() {
      if (pen) return;
      pen = ctx.el(`<form class="pen"><p class="d">${ctx.esc(ctx.say('wall.write'))}</p><div class="th-input"><textarea rows="4" maxlength="180" aria-label="${ctx.esc(ctx.say('wall.write'))}" placeholder="Like a text to a friend"></textarea></div><div class="row"></div></form>`);
      const field = pen.querySelector('textarea');
      // the big picture behind it: one of ours. Pictures of strangers would need somebody who checks them
      const used = new Set(items.map((x) => x.scene)), first = kit.scene(ctx, 'wall', (x) => LOOK[x.id] && !used.has(x.id)), all = [first, ...kit.scenes('wall').filter((x) => LOOK[x.id] && x !== first)];
      let photo = first;
      const row = ctx.el('<div class="pics" role="radiogroup" aria-label="The picture behind it"></div>');
      for (const x of all) {
        const f = App.photos[x.photo].focus || [.5, .5], b = ctx.el(`<button type="button" role="radio" aria-checked="${x === first}" aria-label="Picture ${all.indexOf(x) + 1}"><img alt="" loading="lazy" src="${ctx.img(x.photo)}" style="object-position:${f[0] * 100}% ${f[1] * 100}%"></button>`);
        ctx.on(b, 'click', () => { photo = x; for (const c of row.children) c.setAttribute('aria-checked', c === b); });
        row.append(b);
      }
      pen.insertBefore(row, pen.lastElementChild);
      if (ctx.T.id === 'cinema') field.parentNode.style.padding = '12px 0';          // this theme only has a line, the text may use the full width
      const send = () => {
        const text = field.value.trim().replace(/\s+/g, ' '); if (!text) { field.focus(); return; }
        const s = photo, now = items[D.at];
        state.mine.push({ id: 'm' + (state.mine.length + 1), who: ctx.me || 'You', city: '', text, cut: short(text), scene: s.id, after: now.id });
        shut(); const m = state.mine[state.mine.length - 1]; if (App.onWall) Promise.resolve(App.onWall('post', { ...m, photo: s.id })).catch(() => { state.gone[m.id] = 1; ctx.told('That did not go up'); say('That did not go up. No links or numbers, and five a day.'); });
        items = list(); jump(items.findIndex((x) => x.id === m.id));
      };
      pen.lastElementChild.append(ctx.btn({ text: 'Put it up', act: send, small: true }), ctx.link('Close', () => shut()));
      root.append(pen); ctx.fit(pen.firstElementChild, Math.min(W - 40, 600), 64);
      ctx.on(pen, 'submit', (e) => { e.preventDefault(); send(); });
      ctx.anim(pen, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); field.focus({ preventScroll: true });
    }

    kit2.now = D; root.append(head); rest(true);
    return () => { for (const g of [...pages.values()]) drop(g); };
  }
  const kit2 = { css, deck, hot, short, state, LOOK, CUT, clamp, mix, io, ease };
  return kit2;
})();
