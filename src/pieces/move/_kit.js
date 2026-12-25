import { App } from '../../stage/app';
import { trial } from '../../app/trial';
import { Fig } from '../../stage/figure';
/* App.moveKit: what the exercise screens share. A screen is only a picture: real place, big seconds, moving bodies.
   K.version({ id, places, css, build(P, e, ctx, hud) }) -> { css, mount } for App.add('move', id, ...)
   e  = the running workout (src/workout/session.ts): e.left seconds, e.p 0..1 of this move, e.resting, e.pose('me'|'friend') = motion,
        e.t01(motion) = place in the loop 0..1, e.down() = 0 up .. 1 low, e.on('second'|'frame'|'pose'|'rest'|'go', fn)
   P  = one real place (PLACES): photo, floor, light. P.put(node, x, y, w, h) lays a node ON the photo (screen px), P.floor(x, z) = a point of
        the ground (metres right of the middle, metres away from the camera), P.lay(node, ...) lays letters on that ground,
        P.actor('me'|'friend', {...}) puts a body there: 'body' (dark, light behind it) or 'wall' (only its shadow). */
App.moveKit = (() => {
  const K = {}, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), RAD = Math.PI / 180;
  const LONG = { pushup: 1, kneepush: 1, bridge: 1, plank: 1, climb: 1 };
  // ------------------------------------------------------------------ the places
  /* phone / laptop: [u, v, zoom] = photo point in the middle.  yh = eye line, eye = height of the camera in metres (both give the size of a body at
     each depth).  me / friend: [x of the screen, v of the photo where the feet stand].  sun: how far the shadow of one metre falls [right, to you].
     sh = colour and strength of shadows.  body = dark side, middle, light side, edge light.  num, top, low: colour of number, upper and lower words.
     wide: what is different on a wide window.  phoneOnly: a tall photo whose ground does not fit on a wide window.
     shade: how dark [the top, the bottom] is, and down to which percent the top stays that dark (trees or ropes behind the words).
     corner: the same for a wide window, only behind the words. */
  const PLACES = {
    ridge: { photo: 'wide05', patch: [.295, .69, .36, .7815], phone: [.15, .5, 1], laptop: [.3, .62, 1.25], yh: .787, sky: [.7875, .782], flat: [.2, .145], me: [.32, .79], friend: [.76, .7885], meL: [.43, .788], friendL: [.56, .788], body: ['#04090a', '#061113', '#5d8a92'], num: '#1d6474', top: 'dim', low: 'lit', tag: 'dim' },
    desert: { photo: 'road02', phone: [.38, .5, 1], laptop: [.45, .55, 1], yh: .655, sky: [.6545, .6565], eye: 1.05, me: [.32, .845], friend: [.76, .785], sun: [.5, .75], sh: ['#100d0b', .6], body: ['#0b0908', '#1d1815', '#e9cfa6'], num: '#5b4c41', top: 'dim', low: 'lit', tag: 'dim' },
    room: { photo: 'home02', phone: [.79, .5, 1, .35], laptop: [.8, .62, 2.3, .38], yh: .33, eye: 1.2, lens: 1.4, sunlit: '#a8c2cc', me: [.36, .655], friend: [.8, .6], sun: [.35, .8], sh: ['#1a0a04', .62], body: ['#0f0603', '#2b140a', '#ffc98a'], num: 'lit', top: 'lit', low: 'lit', shade: [0, .4] },
    /* People stand flat against the light: flat = height of one metre, part of the photo's height */
    sunset: { photo: 'liked62', bg: 1, phone: [.40, .5, 1], laptop: [.40, .75, 1.15], sky: [.605, .605], flat: [.2, .145], me: [.32, .855], friend: [.76, .835], meL: [.44, .87], friendL: [.6, .85], body: ['#0a0604', '#170d06', '#ffc46b'], num: '#8a3d10', top: 'dim', low: 'lit', shade: [0, .3] },
    park: { photo: 'liked01', bg: 1, phone: [.42, .5, 1], laptop: [.4, .8, 1.1], sky: [.655, .655], flat: [.2, .145], me: [.32, .855], friend: [.76, .84], meL: [.44, .87], friendL: [.6, .85], body: ['#0b0503', '#1c0f08', '#ffd08a'], num: '#a34a16', top: 'dim', low: 'lit', shade: [0, .3] },
    beach: { photo: 'liked60', bg: 1, phone: [.42, .5, 1], laptop: [.4, .8, 1.15], sky: [.7, .7], flat: [.2, .145], me: [.32, .855], friend: [.76, .835], meL: [.44, .87], friendL: [.6, .85], body: ['#050606', '#101312', '#cfd8d3'], num: '#1d2422', top: 'lit', low: 'lit', shade: [.35, .3] },
    rocks: { photo: 'liked89', bg: 1, phone: [.72, .5, 1], laptop: [.62, .75, 1.15], sky: [.79, .82], flat: [.2, .145], me: [.32, .845], friend: [.76, .85], meL: [.36, .8], friendL: [.52, .84], body: ['#07050a', '#120d18', '#e7b9c0'], num: 'lit', top: 'lit', low: 'lit', shade: [.2, .3] },
    sun: { photo: 'liked119', bg: 1, phone: [.485, .5, 1], laptop: [.485, .85, 1.1], sky: [.56, .56], flat: [.15, .115], me: [.5, .825], friend: [.83, .87], meL: [.51, .85], friendL: [.575, .875], body: ['#120504', '#210a06', '#ffb066'], num: 'lit', top: 'lit', low: 'lit', shade: [.15, .25] },
    sea: { photo: 'liked56', bg: 1, wide: { flat: [.095, .072], meL: [.5, .81], friendL: [.64, .81] }, phone: [.52, .5, 1], laptop: [.5, 0.702, 1], sky: [.655, .655], flat: [.19, .14], me: [.42, .805], friend: [.8, .8], body: ['#0b0704', '#1a100a', '#ffca85'], num: '#8c5222', top: 'dim', low: 'lit', shade: [0, .3] },
    harbour: { photo: 'liked58', bg: 1, phone: [.52, .5, 1], laptop: [.5, .8, 1.1], sky: [.845, .845], flat: [.2, .145], me: [.3, .875], friend: [.62, .87], meL: [.4, .885], friendL: [.53, .88], body: ['#06060a', '#0e0d14', '#ffae70'], num: 'lit', top: 'lit', low: 'lit', shade: [.1, .3] },
    terrace: { photo: 'liked57', bg: 1, phoneOnly: 1, phone: [.45, .5, 1], laptop: [.45, 0.528, 1], sky: [.49, .49], flat: [.2, .145], me: [.32, .845], friend: [.76, .82], body: ['#0d0604', '#1f110b', '#ffc08a'], num: 'lit', top: 'lit', low: 'lit', shade: [.25, .3] },
    /* A road that runs away from you: people get smaller with the way */
    road: { photo: 'liked102', bg: 1, wide: { shade: [.5, .3], corner: .72 }, phone: [.52, .5, 1], laptop: [.5, 0.463, 1], sky: [.43, .43], yh: .425, eye: 1.5, me: [.32, .815], friend: [.74, .66], sun: [.25, .35], sh: ['#0c0a0a', .45], body: ['#0a0909', '#191615', '#d9c8c0'], num: '#5d4a4c', top: 'lit', low: 'lit', shade: [.68, .3, 20] },
    bridge: { photo: 'liked45', bg: 1, wide: { shade: [.6, .35], corner: .72 }, phone: [.48, .5, 1], laptop: [.48, 0.524, 1], sky: [.5, .5], yh: .49, eye: 1.6, me: [.32, .83], friend: [.7, .69], sun: [-.5, .5], sh: ['#0a1420', .55], body: ['#070b10', '#111922', '#dfeaf2'], num: '#16283a', top: 'lit', low: 'lit', shade: [.68, .35, 20] },
    crossing: { photo: 'liked38', bg: 1, phone: [.45, .5, 1], laptop: [.45, 0.404, 1], sky: [.39, .39], yh: .37, eye: 1.6, me: [.32, .83], friend: [.74, .67], sun: [.3, .5], sh: ['#050505', .6], body: ['#070707', '#141312', '#f0dccb'], num: 'lit', top: 'lit', low: 'lit', shade: [.3, .35] },
    /* A real wall in the evening sun, two crops of it */
    tiles: { photo: 'liked42', bg: 1, phone: [.8, .42, 1.05], laptop: [.6, .42, 1.05], wall: 1, me: [.36, .8], friend: [.74, .705], m: [.235, .17], sh: ['#120803', .86], ledge: '#120904', num: 'lit', top: 'lit', low: 'lit' },
    stripes: { photo: 'liked42', bg: 1, phone: [.24, .4, 1.05], laptop: [.34, .4, 1.3], wall: 1, me: [.36, .8], friend: [.74, .705], m: [.235, .17], sh: ['#0d0502', .88], ledge: '#0f0703', num: 'lit', top: 'lit', low: 'lit' }
  };
  K.places = PLACES;

  // ------------------------------------------------------------------ one place
  /** css matrix that lays a w x h box on four points (tl, tr, br, bl). */
  K.quad = (w, h, [a, b, c, d]) => {
    const x1 = b[0] - c[0], x2 = d[0] - c[0], y1 = b[1] - c[1], y2 = d[1] - c[1], sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1], n = x1 * y2 - x2 * y1 || 1e-6;
    const g = (sx * y2 - x2 * sy) / n, k = (x1 * sy - sx * y1) / n;
    return `matrix3d(${[(b[0] - a[0] + g * b[0]) / w, (b[1] - a[1] + g * b[1]) / w, 0, g / w, (d[0] - a[0] + k * d[0]) / h, (d[1] - a[1] + k * d[1]) / h, 0, k / h, 0, 0, 1, 0, a[0], a[1], 0, 1].map((v) => +v.toFixed(7)).join()})`;
  };

  /** All drawing stays on the processor and goes to the screen once: much faster here than sending each step to the graphics chip. */
  const pen = (c) => c.getContext('2d', { willReadFrequently: true });
  const page = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; pen(c); return c; };

  function place(ctx, host, id, e, hud, area) {
    const one = PLACES[id], W = area ? area.w : ctx.W, H = area ? area.h : ctx.H, phone = W < H * 1.1, s = phone ? one : { ...one, ...one.wide }, c = (area && area.cam) || s[phone ? 'phone' : 'laptop'], offs = [], actors = [];
    const f0 = App.photos[s.photo], zoom = c[3] ? Math.max(c[2], W / (c[3] * f0.w * Math.max(W / f0.w, H / f0.h))) : c[2];     // c[3] = never show more of the width than this
    const live = ctx.live(host, { photo: s.photo, only: s.bg ? 'bg' : undefined, layers: false, pos: [c[0], c[1]], zoom, drift: 'slow', fx: s.fx || 'none', depth: area ? 0 : 1 });
    const node = ctx.el('<div class="on"></div>'), at = App.kit.onPhoto(ctx, live, node), u = at.u, t = hud.tones;
    const y = (v) => live.px([.5, v])[1], x = (v) => live.px([v, .5])[0], tall = y(1) - y(0);
    const P = { id, s, live, node, W, H, phone, u, y, x, tall, sun: (s.sun || [0, 0]).slice(), lean: 0, grow: 1, turn: 0, actors, host,
      num: s.num === 'lit' ? t.lit : s.num === 'dim' ? t.dim : s.num, tone: (k) => (s[k] === 'dim' ? t.dim : t.lit),
      on(k, f) { offs.push(e.on(k, f)); if (k === 'second') f(e.n); return P; },
      put(el, px, py, w, h) { if (typeof el === 'string') el = ctx.el(el); el.style.position = 'absolute'; el.style.left = at.x(px) + 'px'; el.style.top = at.y(py) + 'px'; if (w) el.style.width = w * u + 'px'; if (h) el.style.height = h * u + 'px'; node.append(el); return el; },
      stop() { P.dead = true; offs.forEach((f) => f()); live.stop(); host.remove(); } };
    if (s.patch) { const [a, b, x2, y2] = s.patch.map((v) => v * 100), i = new Image(); i.alt = ''; i.src = ctx.img(s.photo, 'bg'); i.style.cssText = `position:absolute;left:0;top:0;width:100%;height:100%;clip-path:inset(${b}% ${100 - x2}% ${100 - y2}% ${a}%)`; node.append(i); }
    if (s.corner) host.append(ctx.el(`<i class="sh" style="background:radial-gradient(58% 62% at 0 0,rgba(0,0,0,${s.corner}) 45%,transparent)"></i>`));
    if (s.shade) host.append(ctx.el(`<i class="sh" style="background:linear-gradient(rgba(0,0,0,${s.shade[0]}) ${s.shade[2] || 0}%,transparent ${s.shade[2] ? s.shade[2] + 15 : 24}%,transparent 72%,rgba(0,0,0,${s.shade[1]}))"></i>`));

    // the ground: seen by a camera `eye` metres high that looks straight ahead
    const yh = s.yh ? y(s.yh) : 0, f = (s.lens || 1) * tall, eye = (!phone && s.eyeL) || s.eye || 1;
    P.yh = yh;
    P.floor = (mx, z) => [W / 2 + mx * f / z, yh + eye * f / z];
    P.away = (py) => eye * f / Math.max(1, py - yh);              // how far away the ground is at this height of the screen
    P.quad = (el, w, h, pts) => { el.style.transform = K.quad(w, h, pts.map(([a, b]) => [at.x(a), at.y(b)])); };
    /** Lays a node on the ground: middle mx, from z (near) `deep` metres away, `wide` metres wide. */
    P.lay = (el, mx, z, wide, deep) => P.quad(el, el.offsetWidth || 100, el.offsetHeight || 100, [P.floor(mx - wide / 2, z + deep), P.floor(mx + wide / 2, z + deep), P.floor(mx + wide / 2, z), P.floor(mx - wide / 2, z)]);

    P.sized = (fn) => { fn(); ctx.on('fonts', () => { if (!P.dead) fn(); }); };
    /** The seconds in big letters. box in screen px; the digits stand on its lower edge. */
    P.number = (px, py, w, h, o) => {
      o = o || {};
      const el = ctx.el('<p class="d num-big" aria-hidden="true"></p>');
      if (o.into) { o.into.append(el); el.style.position = 'absolute'; } else P.put(el, px, py);
      el.innerHTML = ctx.digits('40');
      const top = o.into ? py : parseFloat(el.style.top);
      Object.assign(el.style, { lineHeight: 1, textAlign: o.align || 'center', color: o.color || P.num }); if (o.into) el.style.left = px + 'px';
      let long = false;                                             // three digits (a part of a walk is two minutes): smaller, so they stay on the screen
      el._fit = () => { const size = el._size = el._full * (long ? .68 : 1); el.style.fontSize = size.toFixed(1) + 'px'; el.style.top = top + h * u - .855 * size + 'px'; };
      P.sized(() => {                                               // letters may arrive late: measured again then
        el.style.width = ''; const now = el.innerHTML; el.innerHTML = ctx.digits('40');
        const size = Math.min(App.fit(el, w * u), h * u / .71);
        el.innerHTML = now; el.style.width = w * u + 'px'; el._full = size; el._fit();
        if (o.then) o.then(el);
      });
      P.on('second', (n) => { el.innerHTML = ctx.digits(String(n)); if (long !== n > 99) { long = n > 99; if (el._full) el._fit(); } });
      return el;
    };
    /** Painted on, not pasted: the letters take the grain of the photo. */
    P.paint = (el) => {
      if (!(window.CSS && CSS.supports && CSS.supports('mask-mode', 'luminance'))) return el;
      const pw = (x(1) - x(0)) * u, ph = tall * u;
      Object.assign(el.style, { maskImage: `linear-gradient(rgba(0,0,0,.72),rgba(0,0,0,.72)),url("${ctx.img(s.photo, 'bg')}")`, maskMode: 'alpha,luminance', maskComposite: 'add', maskRepeat: 'no-repeat', maskSize: `100% 100%,${pw}px ${ph}px`, maskPosition: `0 0,${-parseFloat(el.style.left)}px ${-parseFloat(el.style.top)}px` });
      return el;
    };

    // ---------------------------------------------------------------- bodies
    const cast = s.sun && !s.wall ? P.put('<canvas aria-hidden="true"></canvas>', 0, 0, W, H) : null, cx = cast && pen(cast);
    if (cast) { cast.width = Math.round(W * .5); cast.height = Math.round(H * .5); cast.style.opacity = s.sh[1]; cast.style.zIndex = 3; }
    const span = (m) => { const o = Fig.motions[m]; return [o.max[2] - o.min[2], o.max[0] - o.min[0]]; };
    P.actor = (who, o) => {
      if ((who === 'friend' && !hud.friend) || !e.drawn(who)) return null; // nobody else today, or somebody on a bike
      o = Object.assign({ who, k: 1 }, o);
      const i = who === 'me' ? 0 : 1, spot = (!phone && s[who + 'L']) || s[who], a = Object.assign(o, { x0: (o.x === undefined ? spot[0] : o.x) * W, y: Math.min(o.y === undefined ? y(spot[1]) : o.y, H - (area ? 0 : phone ? 116 : 124)) });
      a.m = o.m || (s.flat ? s.flat[i] * tall : s.m ? s.m[i] * H : (a.y - yh) / eye);
      if (!phone && !o.m && s.m) a.m *= 1.15;
      a.canvas = P.put('<canvas aria-hidden="true"></canvas>', 0, 0, 1, 1); a.pen = pen(a.canvas); a.canvas.style.zIndex = 5 - i;
      if (o.style === 'wall') a.canvas.style.opacity = s.sh[1] * (i ? .78 : 1);
      if (o.tag !== false) {
        a.tag = P.put(i ? `<p class="tag">${ctx.esc(hud.friend.name)} <small>${ctx.esc(hud.friend.note)}</small></p>` : `<p class="tag">${ctx.esc(hud.me)}</p>`, 0, 0);
        a.tag.style.zIndex = 6;
      }
      a.y0 = a.y;
      a.stand = () => {                                             // where and how this move is seen
        const mo = a.now = o.pose ? o.pose() : e.pose(who), long = LONG[mo], [len, deep] = span(mo), room = W * (long ? (i ? .62 : .84) : .6);
        const side = long && s.flat, m = a.size = side ? Math.min(a.m, W * (i ? .37 : .5) / len) : long && o.style === 'wall' ? Math.min(a.m, room / len) : a.m;
        a.y = long && o.lift ? a.y0 - o.lift : a.y0;
        a.yaw = ((long || i) && mo !== 'walk' ? -1 : 1) * (long && len * m > room ? clamp(Math.asin(clamp(room / (len * m), 0, 1)) / RAD, 38, 72) : o.style === 'wall' ? 80 : 68);
        if (o.face) a.yaw = Math.abs(a.yaw) * o.face;
        const half = (len * Math.sin(Math.abs(a.yaw) * RAD) + deep * Math.cos(a.yaw * RAD)) / 2 * m;
        a.x = clamp(a.x0, Math.min(half + 6, W / 2), Math.max(W - half - 6, W / 2));
        a.high = Fig.motions[mo].max[1];
        const up = Math.max(1.95, a.high + .1) * (s.tall || 1) * 1.15, w = Math.min(W * 1.12, Math.max(half * 2, Math.hypot(len, deep) * m) + m * .35), h = (up + (s.wet ? 1.4 : .55)) * m;
        a.box = { x: a.x - w / 2, y: a.y - up * m, w, h };
        Object.assign(a.canvas.style, { left: at.x(a.box.x) + 'px', top: at.y(a.box.y) + 'px', width: w * u + 'px', height: h * u + 'px' });
        const q = o.style === 'wall' ? .62 : Math.min(1.7, window.devicePixelRatio || 1) * P.sharp;
        a.q = q; a.canvas.width = Math.ceil(w * q); a.canvas.height = Math.ceil(h * q);
        if (a.tag) {
          const above = o.tagUp, right = i && long && !s.flat && !s.pitch && !o.alone && o.style !== 'wall', ty = above ? a.y - (Math.min(a.high, 1.74) * (s.tall || 1) + .1) * m - 40 : a.y + (o.style === 'wall' ? 10 : Math.min(26, m * .13 + 4)) + (i && s.down || 0);
          const tone = P.tone(above && s.tag ? 'tag' : s.names ? 'names' : 'low');
          if (!o.free) { a.tag.style.color = tone; a.tag.style.setProperty('--glow', tone === t.dim ? 0 : .5); }
          a.tag.style.top = at.y(ty) + 'px'; a.tag.style.left = at.x(right && phone ? W - 146 : clamp(a.x - (i ? 40 : 24) + (o.tagX || 0), 16, W - (i ? 134 : 80))) + 'px';
        }
      };
      a.view = (q, ox, oy) => { const M = Fig.motions[a.now], w = a.box.w * q, h = a.box.h * q; return { w: ox === undefined ? w : W * q, h: ox === undefined ? h : H * q, yaw: a.yaw + P.turn, pitch: s.pitch || (s.flat || s.wall ? 1 : Math.asin(clamp(eye / 7, 0, .5)) / RAD), dist: s.wall ? 0 : 7, scale: a.size * q, cx: (a.x - (ox === undefined ? a.box.x : ox)) * q, cy: (a.y - (oy === undefined ? a.box.y : oy)) * q, target: [0, 0, (M.min[2] + M.max[2]) / 2] }; };
      a.stand();
      actors.push(a);
      return a;
    };
    P.sharp = 1;
    let fr = null, fine = null, prF = null, low = null, pr = null, slow = 8, drawn = 0;
    const post = (x2, v, color) => {                              // the thing you push against: one post
      const z = Fig.motions.wallpush.wall, p = Fig.point(v, 0, 0, z), r = Fig.point(v, 0, 2.15, z), w = .075 * v.scale;
      x2.fillStyle = color; x2.fillRect(p.x - w / 2, r.y, w, p.y - r.y);
    };
    const num = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, pack = (c) => (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0;
    /** Paints the flat shape: a little lighter at the top (the air between you and him), one thin bright edge where the light comes from. One walk over the points. */
    function light(pic, b, edge, y0, y1) {
      const q = pic.buf, z = q.z, px = q.px, w = q.w, k = pic.k, e = Math.max(1, Math.round(edge * k)), off = e - e * w, C0 = num(b[0]), C1 = num(b[1]), R = pack(num(b[2]).map((v, i) => Math.round(v * .85 + C1[i] * .15))) & 0xffffff;
      for (let y = Math.max(e, q.by0); y <= q.by1; y++) {
        const f = clamp(((y / k + pic.y) - y0) / (y1 - y0), 0, 1), c = pack(C0.map((v, i) => Math.round(C1[i] + (v - C1[i]) * f))) & 0xffffff;
        for (let i = y * w + q.bx0, end = y * w + Math.min(q.bx1, w - e - 1); i <= end; i++) if (z[i] > -1e8) px[i] = (px[i] & 0xff000000 | (z[i + off] > -1e8 ? c : R)) >>> 0;
      }
      q.cx.putImageData(q.img, 0, 0);
    }
    /** Somebody with the light behind him: a dark shape, no 3D doll. */
    function body(a, T) {
      const g = a.pen, v = a.view(a.q), b = s.body, cw = a.canvas.width, ch = a.canvas.height, big = v.scale > 230 && P.sharp === 1 && a.who === 'me';
      fr = Fig.frame(a.now, T, fr);
      const pic = Fig.shade(big ? (prF = Fig.project(fine = Fig.refine(fr, fine), v, prF)) : (pr = Fig.project(fr, v, pr)), { flat: b[0], ss: a.q < 1.3 && P.sharp === 1 ? 1.4 : 1 });
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, cw, ch);
      if (!pic) return;
      const draw = () => { if (a.now === 'wallpush') post(g, v, b[0]); g.drawImage(pic.canvas, pic.x, pic.y, pic.w, pic.h); };
      light(pic, b, Math.max(.9, v.scale * .0085), v.cy - 1.75 * v.scale, v.cy);
      if (s.wet) {                                                   // in the wet ground, gone after a metre
        g.save(); g.globalAlpha = s.wet; g.translate(0, 2 * v.cy); g.scale(1, -1); draw(); g.restore();
        const w = g.createLinearGradient(0, v.cy, 0, v.cy + v.scale * 1.3); w.addColorStop(0, 'rgba(0,0,0,0)'); w.addColorStop(1, 'rgba(0,0,0,1)');
        g.globalCompositeOperation = 'destination-out'; g.fillStyle = w; g.fillRect(0, v.cy, cw, ch - v.cy); g.globalCompositeOperation = 'source-over';
      }
      if (!s.flat) Fig.ground(g, fr, v, { color: s.sh[0], alpha: .8 });
      draw();
    }
    /** Shadow on the ground: every point of the body goes down along the sun. */
    function onGround(a, T) {
      const q = .5, v = a.view(q, 0, 0), k = Math.cos(v.yaw * RAD), z = Math.sin(v.yaw * RAD), lx = P.sun[0] * k - P.sun[1] * z, lz = P.sun[0] * z + P.sun[1] * k;
      fr = Fig.frame(a.now, T, fr); low = low || { pos: new Float32Array(fr.pos.length), nor: fr.nor };
      for (let i = 0; i < fr.pos.length; i += 3) { const h = Math.max(0, fr.pos[i + 1]); low.pos[i] = fr.pos[i] + h * lx; low.pos[i + 1] = 0; low.pos[i + 2] = fr.pos[i + 2] + h * lz; }
      low.motion = a.now; low.nor = fr.nor; low.g = fr.g;
      pr = Fig.project(low, v, pr);
      const pic = Fig.shade(pr, { flat: s.sh[0], ss: 1 });
      if (!pic) return;
      soft(cx, pic, v.cx, v.cy, [[0, 1], [.035, .985], [-.035, 1.015], [.06, 1.01]]);
      if (a.now === 'wallpush') { const w = Fig.motions.wallpush.wall, p = Fig.point(v, 0, 0, w), r = Fig.point(v, 2.1 * lx, 0, w + 2.1 * lz); cx.strokeStyle = s.sh[0]; cx.lineWidth = .07 * v.scale; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(r.x, r.y); cx.stroke(); }
    }
    /** The sun is not a point: the same shadow a few times, turned a little around the feet. Sharp at the feet, soft at the head. */
    function soft(g, pic, ox, oy, list, more) {
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 / list.length;
      for (const [k, z] of list) { g.setTransform(1, 0, 0, 1, ox, oy); if (more) g.transform(...more); g.transform(1, k * .5, k, z, 0, 0); g.drawImage(pic.canvas, pic.x - ox, pic.y - oy, pic.w, pic.h); }
      g.restore();
    }
    function onWall(a, T) {
      const g = a.pen, v = a.view(a.q);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, a.canvas.width, a.canvas.height);
      fr = Fig.frame(a.now, T, fr); pr = Fig.project(fr, v, pr);
      const pic = Fig.shade(pr, { flat: s.sh[0], ss: 1 }), up = (s.tall || 1) * P.grow;
      if (pic) soft(g, pic, v.cx, v.cy, a.who === 'me' ? [[0, 1], [.012, .995], [-.012, 1.005]] : [[0, 1], [.03, .99], [-.03, 1.01], [.015, 1.015]], [1, 0, P.lean, up, 0, 0]);
      if (a.now === 'wallpush') { g.setTransform(1, 0, P.lean, up, v.cx, v.cy); g.translate(-v.cx, -v.cy); post(g, v, s.sh[0]); }
    }
    P.draw = (once) => {
      if (P.dead || !P.ready || (P.rests && !once)) return;
      const t0 = performance.now();
      if (cx) { cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cast.width, cast.height); }
      for (const a of actors) {
        const T = a.still === undefined ? e.t01(a.now) : a.still;
        if (a.style === 'wall') onWall(a, T); else { if (cx) onGround(a, T); body(a, T); }
      }
      if (++drawn < 45) return;                                     // the first ones are always slow
      slow += (performance.now() - t0 - slow) * .05;                 // a slow phone gets a smaller picture, not a jerky one
      if (slow > 18 && P.sharp > .6) { P.sharp *= .8; slow = 8; drawn = 0; actors.forEach((a) => a.stand()); P.draw(true); }
    };
    P.pose = () => {
      if (!P.ready) return;
      for (const a of actors) {
        if (a.still !== undefined) continue;
        const goal = a.canvas.style.opacity || 1, swap = () => { a.stand(); P.draw(true); };
        if (ctx.reduced || (a.pose ? a.pose() : e.pose(a.who)) === a.now) { swap(); continue; }
        const go = ctx.anim(a.canvas, [{ opacity: goal }, { opacity: 0 }], { duration: 200, easing: 'io', fill: 'forwards' });
        go.finished.then(() => { if (P.dead) return; swap(); go.cancel(); ctx.anim(a.canvas, [{ opacity: 0 }, { opacity: goal }], { duration: 320, easing: 'io' }); }, () => {});
      }
    };
    P.on('pose', P.pose);
    P.on('frame', (now) => { if (P.each) P.each(now); P.draw(); });
    return P;
  }

  // ------------------------------------------------------------------ the whole screen
  const opens = {};
  K.version = (o) => {
    const me = '.v-move-' + o.id;
    return {
      css: `${me}{background:var(--ground);overflow:hidden;touch-action:pan-y}
        ${me} .pl,${me} .sh{position:absolute;inset:0}${me} .pl{overflow:hidden}${me} .sh,${me} .on{pointer-events:none}
        ${me} .tag{transition:color 700ms var(--io)}
        ${me} .num-big{white-space:nowrap;margin:0}${me} .tag{margin:0;text-shadow:0 0 12px rgba(0,0,0,var(--glow,.5));font-size:16px;line-height:1.2;font-weight:var(--t-b);white-space:nowrap}${me} .tag small{display:block;font-size:13px;font-weight:var(--t-w)}
        ${(o.css || '').replace(/&/g, me)}`,
      mount(ctx) {
        // the workout itself (time, moves, voice) runs in src/workout/session.ts. This screen only shows it.
        const e = ctx.session, hud = { tones: App.kit.tones(ctx), friend: e.friend, me: ctx.me || 'You', tone: (s) => e.tone(s.top === 'dim' ? 'dim' : 'lit', s.low === 'dim' ? 'dim' : 'lit') }, list = o.own ? o.places : o.places.filter((id) => ctx.device === 'phone' || !PLACES[id].phoneOnly);
        const asked = list.indexOf(trial('scene'));
        // every workout begins at another place
        let k = opens[o.id] = asked >= 0 ? asked : opens[o.id] === undefined ? Math.floor(Math.random() * 12) : opens[o.id] + 1, P = null;
        const open = (first) => {
          const was = P, host = ctx.el('<div class="pl"></div>');
          ctx.root.append(host);
          P = o.own ? o.build(null, e, ctx, hud, host, k) : place(ctx, host, list[k % list.length], e, hud);
          hud.tone(P.s);
          const mine = K.now = P;
          ctx.figReady().then(() => { if (!ctx.alive || mine.dead) return; Fig.canvas = Fig.canvas || page; mine.ready = true; if (!o.own) o.build(mine, e, ctx, hud); mine.draw(); }, () => {});
          if (first) return;
          if (ctx.reduced) { was.stop(); return; }
          // the next place comes up from below while the camera of the old one goes on
          ctx.anim(host, [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 1300, easing: 'io2' }).finished.then(() => was.stop(), () => {});
          ctx.anim(was.host, [{ transform: 'none' }, { transform: 'translateY(-18%)' }], { duration: 1300, easing: 'io2' });
        };
        open(true);
        if (!o.stay) for (const type of ['rest', 'next']) ctx.off(e.on(type, () => ctx.after(1100, () => { k++; open(false); })));
        // your hand turns the bodies, so you can see the move from the side or the front
        let from = null;
        ctx.on(ctx.root, 'pointerdown', (ev) => { if (!ev.target.closest('button')) from = ev.clientX; });
        ctx.on(ctx.root, 'pointermove', (ev) => { if (from !== null && P) { P.turn = clamp((ev.clientX - from) * .45, -90, 90); if (P.others) P.others.forEach((x) => { x.turn = P.turn; }); } });
        for (const type of ['pointerup', 'pointercancel']) ctx.on(ctx.root, type, () => { from = null; });
        ctx.off(e.on('frame', () => { if (from === null && P && P.turn) { P.turn = Math.abs(P.turn) < .4 ? 0 : P.turn * .93; if (P.others) P.others.forEach((x) => { x.turn = P.turn; }); } }));
        ctx.off(() => { if (P) P.stop(); });
      }
    };
  };
  K.place = place;
  return K;
})();
