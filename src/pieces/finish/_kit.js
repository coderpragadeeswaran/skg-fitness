import { App } from '../../stage/app';
import { trial } from '../../app/trial';
/* App.finishKit: what all ten finish cards share: the 24 daily lines, the small text, Share, Another photo, Use mine, Done, the name.
   A version says: FK.page(ctx, { id, kind, line, scenes:{walk:[..],ride:[..],home:[..]}, make(e) -> pic, .. })
     e   = { ctx, host, s: scene, text, done, W, H, phone, near:[scene before, scene after], first, foot: y where the small text begins }
     pic = { ready, write(text), enter(first), end(), low: lower edge of the 4:5 crop in px (else it begins at the top), top: 'light'|'dark' }
   Own photo: a scene like the others with own:true; its calm side is measured, the words go there. */
App.finishKit = (() => {
  const K = {}, mem = {}, cap = (v, a, b) => Math.min(b, Math.max(a, v)), io = (p) => { p = cap(p, 0, 1); return p * p * (3 - 2 * p); };
  Object.assign(K, { cap, io, out: (p) => 1 - Math.pow(1 - cap(p, 0, 1), 3), mix: (a, b, p) => a + (b - a) * p });

  // ------------------------------------------------ one line a day. n = with a name, f = no name yet
  const L = (kind, n, f) => ({ kind, n, f: f || n });
  K.lines = [
    L('any', '{me} was here', 'We were here'), L('any', 'Went\nanyway'), L('any', '{day}, sorted'), L('any', 'That was {min} min'), L('any', 'Didn’t\noverthink it'),
    L('any', 'Ok {me}, that was nice', 'Ok, that was nice'), L('any', 'Phone down, {min} min'), L('any', 'Done by {to}'), L('any', 'Small one, done'), L('any', '{me} and {friend}, done', 'Me and {friend}, done'),
    L('walk', 'Out and\nback'), L('walk', 'Took\nthe long way'), L('walk', 'Once around\nthe block'), L('walk', 'Just walked'), L('walk', 'Shoes did\ntheir job'),
    L('ride', 'Two wheels, {min} min'), L('ride', 'Took the bike'), L('ride', 'Out,\nthen home'), L('ride', 'Wind was free'), L('ride', 'Bike out, bike in'),
    L('home', 'Did it\nin socks'), L('home', 'Floor time, {min} min'), L('home', 'The sofa\ncan wait')
  ];
  K.fill = (line, done) => String((App.me ? line.n : line.f) || line).replace(/\{(\w+)\}/g, (a, k) => ({ ...done, me: App.me }[k] || ''));
  /** What was just done, filled by the app before this page opens (src/app/bridge.ts). kind: walk | ride | home */
  K.day = () => App.data.done;

  // ------------------------------------------------ scenes and photos
  /** The camera that puts a line of the photo (horizon, shore; 0..1) on y px of the screen. Never an empty edge. */
  K.level = (photo, W, H, line, y, x, zoom) => {
    const f = App.photos[photo], k0 = Math.max(W / f.w, H / f.h), k = Math.max(k0 * Math.max(zoom || 1, 1.045), (1.02 * H - y) / (f.h * (1 - line)), (y + .02 * H) / (f.h * line));
    return { zoom: k / k0, pos: [x, line + (H / 2 - y) / (f.h * k)] };
  };
  /** A scene of js/scenes.js, with changes for this card. The dark at the bottom comes from the page. */
  K.scene = (id, more) => {
    const s = (App.sceneList || []).find((x) => x.id === id) || { id, fx: 'none' }, m = more || {}, r = { ...s, ...m };
    for (const d of ['phone', 'laptop']) { r[d] = { zoom: 1, tone: 'light', small: { x: .06, y: .8, w: .8 }, ...s[d], ...m[d] }; const sh = { ...r[d].shade }; delete sh.bottom; r[d].shade = sh; }
    return r;
  };
  /** App.kit.picture, with a veil that is larger than the screen: it moves with the words and must not show its edge. */
  K.picture = (e, o) => { const p = App.kit.picture(e.ctx, e.host, e.s, e.text, o || {}); p.words.firstElementChild.style.inset = '-40px'; return p; };
  /** Light of a part of the screen: { light: 0..1, calm: small = calm }. Reads the picture itself. */
  function look(img, box, r) {
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), k = img.naturalWidth / box.w, n = 16;
    c.width = c.height = n;
    x.drawImage(img, (r.x - box.x) * k, (r.y - box.y) * k, r.w * k, r.h * k, 0, 0, n, n);
    const d = x.getImageData(0, 0, n, n).data, v = []; for (let i = 0; i < d.length; i += 4) v.push((d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255);
    const m = v.reduce((a, b) => a + b, 0) / v.length;
    return { light: m, calm: Math.sqrt(v.reduce((a, b) => a + (b - m) * (b - m), 0) / v.length) };
  }
  const load = (src) => new Promise((ok) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  K.load = load;
  /** Own picture -> a scene. Never leaves the phone. */
  async function mine(url, W, H, phone) {
    const big = await load(url); if (!big || !big.naturalWidth) return null;
    const q = Math.min(1, 1700 / Math.max(big.naturalWidth, big.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(big.naturalWidth * q); c.height = Math.round(big.naturalHeight * q); c.getContext('2d').drawImage(big, 0, 0, c.width, c.height);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .9)), src = URL.createObjectURL(blob), img = await load(src);
    const w = c.width, h = c.height, k = Math.max(W / w, H / h) * 1.045, pos = [.5, .46], name = 'own' + Date.now();
    const box = { x: cap(W / 2 - pos[0] * w * k, W - w * k, 0), y: cap(H / 2 - pos[1] * h * k, H - h * k, 0), w: w * k };
    const places = phone ? [[.05, .085, .9, .24, 0], [.05, .52, .9, .2, .025], [.05, .32, .9, .22, .07]] : [[.04, .12, .46, .42, 0], [.5, .12, .46, .42, 0], [.04, .46, .5, .34, .02], [.3, .12, .4, .3, .05]];
    const best = places.map((p) => { const l = look(img, box, { x: p[0] * W, y: p[1] * H, w: p[2] * W, h: p[3] * H }); return { p, l, s: l.calm + p[4] }; }).sort((a, b) => a.s - b.s)[0];
    const tone = best.l.light < .62 ? 'light' : 'dark', cam = { pos, zoom: 1, text: { x: best.p[0], y: best.p[1], w: best.p[2], h: best.p[3] }, tone, small: { x: .06, y: .8, w: .8 }, shade: { all: tone === 'light' ? cap((best.l.light - .2) * .5, 0, .2) : .08 } };
    if (K.own) { URL.revokeObjectURL(K.own.src); delete App.photos[K.own.photo]; }
    App.photos[name] = { w, h, face: null, cut: null, bg: false, ground: .82, free: null, focus: pos, vanish: null, tone: tone === 'light' ? 'dark' : 'light', see: 'none' };
    return (K.own = { id: name, photo: name, own: true, src, fx: 'none', low: best.p[1] > .4, phone: cam, laptop: cam });
  }
  /** ctx that also knows the own picture. */
  const ownCtx = (ctx, s) => {
    const c = Object.create(ctx);
    c.img = (name, kind, o) => (name === s.photo ? s.src : ctx.img(name, kind, o));
    c.live = (el, o) => App.livePhoto(el, o, c);
    return c;
  };
  /** A layer ON the photo, under the person, that takes the light and the grain of the photo: paint, chalk, sun.
      x(), y() turn px of the screen into px of the layer; at([u,v]) a point of the photo. keep = how much stays where the photo is black. */
  K.paper = (e, live, keep, more) => {
    const wrap = e.ctx.el('<div></div>'), P = App.kit.onPhoto(e.ctx, live, wrap), url = e.ctx.img(e.s.photo, 'bg'), b = live.box;
    wrap.style.zIndex = 1;
    if (keep < 1 && url && window.CSS && CSS.supports && CSS.supports('mask-mode', 'luminance')) Object.assign(wrap.style, { maskImage: `linear-gradient(rgba(0,0,0,${keep}) 0 100%),url("${url}")`, maskMode: 'alpha,luminance', maskComposite: 'add', maskSize: '100% 100%', maskRepeat: 'no-repeat' });
    if (more) Object.assign(wrap.style, more);
    return { wrap, ...P, at: (p) => [(p[0] * b.w) * P.u, (p[1] * b.h) * P.u] };
  };
  /** Lays a flat w x h box on four points (tl tr br bl). css = matrix3d, at(u,v) = where a point lands. */
  K.onto = (w, h, p) => {
    const [a, b, c, d] = p, x1 = b[0] - c[0], x2 = d[0] - c[0], y1 = b[1] - c[1], y2 = d[1] - c[1], sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1], det = x1 * y2 - x2 * y1 || 1e-9;
    const g = (sx * y2 - x2 * sy) / det, k = (x1 * sy - sx * y1) / det, m = [b[0] - a[0] + g * b[0], d[0] - a[0] + k * d[0], a[0], b[1] - a[1] + g * b[1], d[1] - a[1] + k * d[1], a[1], g, k];
    return { at: (u, v) => { const q = m[6] * u + m[7] * v + 1; return [(m[0] * u + m[1] * v + m[2]) / q, (m[3] * u + m[4] * v + m[5]) / q]; },
      css: `matrix3d(${[m[0] / w, m[3] / w, 0, m[6] / w, m[1] / h, m[4] / h, 0, m[7] / h, 0, 0, 1, 0, m[2], m[5], 0, 1].map((n) => +n.toFixed(8)).join(',')})` };
  };
  /** Rough edge of a brush or roller. p = 0..1 painted. way 'up' = from the bottom, 'right' = from the left. */
  K.brush = (p, way, seed) => {
    if (p >= 1) return 'none';
    const n = 9, e = []; for (let i = 0; i <= n; i++) e.push([p * 118 - 9 + Math.sin(i * 2.4 + (seed || 0)) * 2.6, i / n * 124 - 12]);
    return 'polygon(' + (way === 'up' ? ['112% 112%', '-12% 112%', ...e.map((q) => `${q[1].toFixed(1)}% ${(100 - q[0]).toFixed(1)}%`)] : ['-12% -12%', ...e.map((q) => `${q[0].toFixed(1)}% ${q[1].toFixed(1)}%`), '-12% 112%']).join(',') + ')';
  };
  /** fn(0..1) for ms. Ends at 1, also in calm mode. */
  K.run = (ctx, ms, fn, wait) => new Promise((ok) => {
    if (ctx.reduced) { fn(1); return ok(); }
    fn(0); let t0 = 0;
    ctx.raf((t) => { t0 = t0 || t + (wait || 0); const p = cap((t - t0) / ms, 0, 1); fn(p); if (p >= 1) ok(); return p < 1; });
  });
  /** The hand on the picture. f.move(dx, dy, x, y), f.up(dx, dy), f.tap(x, y). A soft way back: h.x, h.y follow with weight; f.each(x, y) */
  K.hand = (ctx, el, f) => {
    let d = null, busy = false; const h = { x: 0, y: 0, ax: 0, ay: 0 };
    const go = () => { if (busy || !f.each) return; busy = true; ctx.raf((t, dt) => { const k = 1 - Math.exp(-dt / (d && d.on ? 45 : 170)); h.x += (h.ax - h.x) * k; h.y += (h.ay - h.y) * k; f.each(h.x, h.y); busy = !!(d && d.on) || Math.hypot(h.ax - h.x, h.ay - h.y) > .2; return busy; }); };
    ctx.on(el, 'pointerdown', (e) => { if (!e.target.closest('button,input,form')) d = { x: e.clientX, y: e.clientY, id: e.pointerId, t: performance.now() }; });
    ctx.on(el, 'pointermove', (e) => {
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.on) { if (Math.hypot(dx, dy) < 8) return; d.on = true; try { el.setPointerCapture(d.id); } catch (x) { /* fine without */ } }
      h.ax = dx; h.ay = dy; if (f.move) f.move(dx, dy, e.clientX, e.clientY); go();
    });
    const up = (e) => { if (!d) return; const q = d; d = null; if (q.on) { const dx = h.ax, dy = h.ay; if (!f.stay) h.ax = h.ay = 0; if (f.up) f.up(dx, dy); go(); } else if (e.type === 'pointerup' && f.tap && performance.now() - q.t < 500) f.tap(e.clientX, e.clientY); };
    ctx.on(el, 'pointerup', up); ctx.on(el, 'pointercancel', up);
    return h;
  };

  // ------------------------------------------------ the page
  K.css = (id) => { const P = '.v-finish-' + id; return `
${P}{overflow:hidden}
${P} .po{position:relative;height:100%;min-height:520px;overflow:hidden;isolation:isolate;background:var(--ground);user-select:none;-webkit-user-select:none}
${P} .pic{position:absolute;inset:0;overflow:hidden;touch-action:none;clip-path:inset(0);transition:clip-path 680ms var(--io)}
${P} .lay{position:absolute;inset:0}
${P} .dusk{position:absolute;left:0;right:0;bottom:0;height:min(54%,400px);z-index:4;pointer-events:none;transform-origin:50% 100%;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.22) 34%,rgba(0,0,0,.6) 66%,rgba(0,0,0,.78));transition:transform 680ms var(--io)}
${P} .top{position:absolute;z-index:6;left:20px;right:20px;top:calc(8px + env(safe-area-inset-top));display:flex;justify-content:space-between;align-items:center;pointer-events:none}
${P} .top>*{pointer-events:auto;transition:color 500ms,opacity 300ms,transform 680ms var(--io)}
${P} .top b{font-size:17px}
${P} .foot{position:absolute;z-index:6;left:20px;right:20px;bottom:calc(6px + env(safe-area-inset-bottom));color:var(--lit);pointer-events:none}
${P} .foot>*{pointer-events:auto}
${P} .say{transition:transform 680ms var(--io);pointer-events:none}
${P} .line{line-height:calc(var(--d-lh) + .1);margin-bottom:8px;transition:opacity 260ms,transform 680ms var(--io)}
${P} .high{position:absolute;z-index:6;left:20px;right:20px;top:calc(56px + env(safe-area-inset-top));color:var(--lit);pointer-events:none}
${P} .meta{font-size:15px;line-height:1.36;margin-bottom:14px;text-shadow:0 0 12px rgba(0,0,0,.35)}
${P} .acts{display:flex;justify-content:space-between;margin-top:4px;transition:opacity 260ms;font-size:15px}
${P} .demo{position:absolute;left:0;right:0;bottom:0;min-height:44px;display:flex;align-items:center;justify-content:center;font-size:15px;color:var(--ink);opacity:0;pointer-events:none;transition:opacity 300ms}
${P} .who{display:flex;align-items:center;gap:10px;margin:-6px 0 10px;font-size:15px;min-height:44px;transition:opacity 260ms}
${P} .who input{flex:1;min-width:0;height:36px;font-size:17px;background:none;border:0;border-bottom:2px solid currentColor;user-select:text;-webkit-user-select:text}
${P} .who input:focus-visible{outline:none;border-bottom-width:4px}
${P} .who button{min-width:44px;min-height:44px}
${P} .sent .acts,${P} .sent .top .lnk,${P} .sent .who{opacity:0;pointer-events:none}
${P} .sent .demo{opacity:1}
${P} .read{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media(min-width:800px){
${P} .top{left:40px;right:40px;top:20px}${P} .high{left:40px;top:72px}
${P} .foot{left:40px;right:40px;bottom:30px;display:grid;grid-template-columns:1fr auto;column-gap:40px;align-items:end}
${P} .say{grid-row:1/4}${P} .meta{margin:0;font-size:16px}
${P} .who{grid-column:2;width:360px;margin:0 0 8px}${P} .foot .btn{grid-column:2;min-width:300px}
${P} .acts{grid-column:2;gap:26px}${P} .demo{left:auto;width:300px}}`; };

  K.page = (ctx, o) => {
    const { root, W, H } = ctx, phone = ctx.device === 'phone', t = App.kit.tones(ctx), done = K.day(o.kind), again = ctx.pageRec && ctx.pageRec.again && ctx.pageRec.again.length;
    const every = [...(o.scenes.home || []), ...(o.scenes.walk || []), ...(o.scenes.ride || [])];
    const all = every.map((s) => (typeof s === 'string' ? K.scene(s) : s)), bike = (s) => (App.sceneList || []).some((x) => x.photo === s.photo && (x.tags || []).includes('ride'));
    // the photo follows what you did: a bike after a ride, and only then
    const fits = all.filter((s) => bike(s) === (done.kind === 'ride')), list = fits.length ? fits : all, asked = list.findIndex((s) => s.id === trial('scene'));
    const lines = K.lines.filter((l) => (l.kind === 'any' || l.kind === done.kind) && (done.friend || !l.n.includes('{friend}')));
    const m = mem[o.id] = mem[o.id] || { p: (asked >= 0 ? asked : Math.floor(Math.random() * list.length)) - 1, l: Math.max(0, lines.findIndex((l) => l.n === o.line)) - 1 };
    const po = ctx.el(`<div class="po"><div class="pic"><div class="dusk"></div></div><h1 class="read"></h1>
      <div class="top"><b>${App.name}</b></div>
      <div class="foot"><div class="say"><p class="d line" hidden></p><p class="meta"></p></div><div class="acts"></div><p class="demo" aria-live="polite"></p></div></div>`);
    const $ = (s) => po.querySelector(s), pic = $('.pic'), say = $('.say'), dusk = $('.dusk'), acts = $('.acts'), line = $('.line'), up = o.lineTop && ctx.el('<div class="high"></div>');
    po.style.setProperty('--lit', t.lit); po.style.setProperty('--dim', t.dim);
    $('.meta').innerHTML = o.meta ? o.meta(done, ctx) : `<b>${ctx.esc(done.what)}, ${done.min} min</b>, ${done.from} to ${done.to}<br>${ctx.esc(done.withWhom)}`;
    let now = null, busy = false, text = '';
    const page = { po, pic, done, lit: t.lit, dim: t.dim, phone, W, H, get now() { return now; } };

    const words = () => { const l = lines[m.l % lines.length]; text = K.fill(l, done); const big = o.big ? o.big(done, text) : text; $('.read').textContent = (big + (o.big ? '. ' + text : '')).replace(/\n/g, ' '); if (o.big) { line.hidden = false; App.kit.big(ctx, line, text, ...(line.classList.contains('up') ? o.lineTop : o.line2 || [phone ? 300 : 420, phone ? 40 : 56, 1])); } return big; };
    /** The next line on the same picture. */
    page.next = () => { m.l++; const w = words(); if (now && now.write) now.write(w); };
    function show(first) {
      if (busy) return; busy = true;
      const s = K.own && !m.shuffled ? K.own : list[((m.p % list.length) + list.length) % list.length], i = Math.max(0, m.p), old = now, cx = s.own ? ownCtx(ctx, s) : ctx;
      if (up) { line.classList.toggle('up', !s.own); (s.own ? say : up).prepend(line); }
      const host = ctx.el('<div class="lay"></div>'); if (old) host.style.opacity = 0; dusk.before(host);
      const p = o.make({ ctx: cx, host, s, text: words(), done, W, H, phone, page, first, foot: H - ($('.foot').offsetHeight || 210) - 10, near: [list[(i + list.length - 1) % list.length], list[(i + 1) % list.length]] });
      p.host = host; p.s = s;
      const tone = (l, r) => { $('.top b').style.color = l === 'dark' ? t.dim : t.lit; $('.top .lnk').style.color = r === 'dark' ? t.dim : t.lit; };
      const side = s[phone ? 'phone' : 'laptop'].small, base = p.top || (side.y < .2 && side.tone) || s[phone ? 'phone' : 'laptop'].tone; if (first) tone(base, base);
      Promise.race([Promise.resolve(p.ready).catch(() => {}), new Promise((ok) => ctx.after(3000, ok))]).then(() => {
        if (!ctx.alive) return;
        now = p; host.style.opacity = '';
        if (p.live && !p.top) load(cx.img(s.photo, 'full')).then((img) => { const b = p.live.box; tone(...[14, W - 80].map((x) => (look(img, { x: b.x, y: b.y, w: b.w }, { x, y: 12, w: 64, h: 34 }).light > .55 ? 'dark' : 'light'))); }).catch(() => {}); else tone(base, base);
        if (p.enter) p.enter(first);
        const bye = () => { if (old) { if (old.end) old.end(); if (old.live && old.live.stop) old.live.stop(); old.host.remove(); } busy = false; };
        if (!old) return bye();
        Promise.resolve(o.swap && !ctx.reduced ? o.swap(old, p) : ctx.anim(host, [{ opacity: 0, transform: 'scale(1.045)' }, { opacity: 1, transform: 'none' }], { duration: 1000, easing: 'io' }).finished).then(bye, bye);
      });
    }

    // ---- the few controls
    const doneLink = ctx.link('Done', 'go:today'); $('.top').append(doneLink);
    let sent = 0;
    const share = ctx.btn({ text: 'Share', done: 'Ready to send', toggle: true, wide: phone, act: (b, on) => {
      const n = ++sent; frame(on);
      const note = $('.demo');
      if (!on) return;
      note.textContent = '';
      const open = () => { if (n === sent && b.isConnected && b.dataset.state === 'on') b.click(); };
      App.shareCard({ photo: now.s.own ? now.s.src : ctx.img(now.s.photo), cut: now.s.own || !App.photos[now.s.photo].cut ? null : { src: ctx.img(now.s.photo, 'cut'), at: App.photos[now.s.photo].cut }, focus: now.s.phone.pos || (App.photos[now.s.photo] || {}).focus || undefined, text, done })
        .then((how) => { note.textContent = how; ctx.after(how ? 2600 : 600, open); }, (e) => { App.fail('share', e); note.textContent = 'That did not work. Try again?'; ctx.after(2600, open); });
    } });
    acts.before(share);
    /** Share: the picture closes to the 4:5 that chats and feeds show, with the small text inside. Then it opens again. */
    function frame(on) {
      po.classList.toggle('sent', on);
      const top = $('.top b');
      if (!on) { pic.style.clipPath = say.style.transform = dusk.style.transform = top.style.transform = line.style.transform = line.style.opacity = ''; return; }
      const r = po.getBoundingClientRect(), low = share.getBoundingClientRect().top - r.top - 14, h = phone ? Math.min(W * 1.25, low - 8) : H - 128, w = phone ? h * .8 : W - 48;
      const y = phone ? cap(((now && now.low) || 0) - h, 8, low - h) : 24, x = (W - w) / 2, by = y + h - 14 - (say.getBoundingClientRect().bottom - r.top);
      pic.style.clipPath = `inset(${y}px ${x}px ${H - y - h}px ${x}px)`;
      say.style.transform = `translate(${x}px,${by}px)`; dusk.style.transform = `translateY(${y + h - H}px) scaleY(.5)`; top.style.transform = `translate(${x}px,${y}px)`;
      const high = line.classList.contains('up'); if (high) line.style.transform = `translate(${x}px,${y}px)`; if (o.big && !o.line2 && !(high && y < 40)) line.style.opacity = 0;
    }
    const pick = App.kit.pick(ctx, async (url) => { const s = await mine(url, W, H, phone).catch(() => null); if (s && ctx.alive) { m.shuffled = false; show(); } });
    root.lastElementChild.setAttribute('aria-label', 'Your own photo');
    page.shuffle = () => { if (busy) return; m.p++; m.l++; m.shuffled = true; show(); };
    acts.append(ctx.link('Another photo', page.shuffle), ctx.link('Use mine', pick),
      ctx.link('Streak', () => { App.data.forStreak = now && now.s.own ? { own: now.s.src } : { photo: now && now.s.photo }; App.go('streak'); }));
    if (!App.me && !m.asked) {                          // the only place where the app asks the name. It can be ignored
      const f = ctx.el(`<form class="who"><label for="who-${o.id}">What do we call you?</label><input id="who-${o.id}" maxlength="14" autocomplete="given-name" autocapitalize="words" enterkeyhint="done"><button>Ok</button></form>`);
      share.before(f);
      ctx.on(f, 'submit', (ev) => { ev.preventDefault(); const v = f.querySelector('input'); v.blur(); if (!v.value.trim()) return; App.setName(v.value); 
        f.textContent = 'Gotcha, ' + App.me; const w = words(); if (now && now.write) now.write(w); ctx.after(2600, () => f.remove()); });
    }
    if (up) po.append(up);
    root.append(po);
    if (!again) { m.p++; m.l++; }
    show(true);
    return page;
  };
  return K;
})();
