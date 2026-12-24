import { App } from '../../stage/app';
import './_kit';
/* Landing "Painted wall": the words are painted on an old wall. Touch it and colour runs along the cracks. */
(function () {
  const K = App.landKit, P = '.v-landing-cracks';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  /** The 1 to 3 lines that get biggest in a box. len(word) = width at 100 px. \n in the text is a wished break. */
  function breakLines(text, w, h, len, gap, lead) {
    const wish = text.split('\n').map((r) => r.trim().split(/\s+/)), words = wish.flat(), n = words.length, width = words.map(len);
    let mask = 0, at = 0, best = null;
    for (const r of wish.slice(0, -1)) { at += r.length; mask |= 1 << (at - 1); }
    for (let m = 0; m < 1 << (n - 1); m++) {
      const rows = [[]], wide = [0];
      let ugly = 1;
      for (let i = 0; i < n; i++) {
        if (i && (m >> (i - 1)) & 1) { rows.push([]); wide.push(0); if (/,/.test(text) && !/[,.?!]$/.test(words[i - 1])) ugly = .82; }
        const j = rows.length - 1;
        wide[j] += width[i] + (rows[j].length ? gap : 0);
        rows[j].push(words[i]);
      }
      if (rows.length > 3) continue;
      const size = Math.min(w * 100 / Math.max(...wide), h / (rows.length * lead)), score = size * ugly * (mask && m === mask ? 1.25 : 1);
      if (!best || score > best.score) best = { score, size, rows: rows.map((r) => r.join(' ')), wide: wide.map((x) => x * size / 100) };
    }
    return best;
  }
  /** Photo point p stands on screen point s, `part` of the photo's width is seen. Gives the camera of ctx.live. */
  function aim(photo, W, H, spec) {
    const f = App.photos[photo], cover = Math.max(W / f.w, H / f.h), k = Math.max(cover * 1.045, W / (f.w * spec.part));
    return { zoom: k / cover, pos: [spec.p[0] + (.5 - spec.s[0]) * W / (k * f.w), spec.p[1] + (.5 - spec.s[1]) * H / (k * f.h)] };
  }
  /** A picture that was not shown yet and has a place in this page's own list. */
  const nextOf = (ctx, spots, not) => {
    const mine = Object.keys(spots).filter((p) => spots[p][ctx.device]), s = ctx.nextScene((x) => mine.includes(x.photo) && x.photo !== not);
    return mine.includes(s.photo) && s.photo !== not ? s.photo : mine.filter((p) => p !== not)[0] || mine[0];
  };

  /** Puts a node ON the photo, under the person. Gives back how px of the screen become px of that node. */
  function onPhoto(ctx, live, node) {
    const b = live.box;
    Object.assign(node.style, { position: 'absolute', inset: 0, pointerEvents: 'none' });
    live.bg.append(node);
    return { u: 1, x: (v) => v - b.x, y: (v) => v - b.y, box: { ox: b.x, oy: b.y, w: b.w, h: b.h } };
  }
  // ------------------------------------------------ painting words into a photo. No pixel of a photo is read, so it works from every address
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const inTime = (ctx, job, ms) => Promise.race([Promise.resolve(job).catch(() => {}), new Promise((ok) => ctx.after(ms, ok))]);
  const more = (file) => import.meta.env.BASE_URL + 'masks/' + file + '.webp';      // small masks of this page, not photos
  /** The display letters of the theme for a canvas. */
  function fontOf(el) {
    const s = getComputedStyle(el), size = parseFloat(s.fontSize) || 16, wd = { '50%': 'ultra-condensed', '62.5%': 'extra-condensed', '75%': 'condensed', '87.5%': 'semi-condensed', '112.5%': 'semi-expanded', '125%': 'expanded' }[s.fontStretch] || '';
    return { weight: +s.fontWeight || 400, space: (parseFloat(s.letterSpacing) || 0) / size, lead: (parseFloat(s.lineHeight) || size) / size, at: (px) => `${s.fontWeight || 400} ${wd} ${px.toFixed(2)}px ${s.fontFamily || 'sans-serif'}` };
  }
  /** Smooth random field: one number a pixel, spots of cx by cy. */
  function field(w, h, cx, cy, seed) {
    const gw = Math.ceil(w / cx) + 2, gh = Math.ceil(h / cy) + 2, g = new Float32Array(gw * gh), out = new Float32Array(w * h);
    let s = seed; for (let i = 0; i < g.length; i++) { s = (s * 16807) % 2147483647; g[i] = s / 2147483647; }
    for (let y = 0; y < h; y++) { const v = y / cy, j = v | 0, fy = v - j;
      for (let x = 0; x < w; x++) { const u = x / cx, i = u | 0, fx = u - i, p = j * gw + i;
        out[y * w + x] = (g[p] * (1 - fx) + g[p + 1] * fx) * (1 - fy) + (g[p + gw] * (1 - fx) + g[p + gw + 1] * fx) * fy; } }
    return out;
  }
  /** Old paint on a wall. The wall's own light and grain come through the letters, the cracks stay open.
      o: dodge, lift = how light the wall gets inside a letter, wear = how much paint is gone, color, cracks = picture, net = where it lies, open 0..1. */
  function painted(draw, area, img, box, q, o) {
    const w = Math.round(area.w * q), h = Math.round(area.h * q), flat = cv(w, h), f = flat.getContext('2d', { willReadFrequently: true });
    f.scale(q, q); f.fillStyle = f.strokeStyle = '#fff'; draw(f);
    const m = f.getImageData(0, 0, w, h), a = m.data, n1 = field(w, h, 2.2 * q, 2.2 * q, 11), n2 = field(w, h, 15 * q, 9 * q, 5), n3 = field(w, h, 70 * q, 46 * q, 3);
    for (let i = 0; i < w * h; i++) if (a[i * 4 + 3]) {
      const n = n1[i] * .34 + n2[i] * .36 + n3[i] * .3;
      a[i * 4 + 3] = smooth(.3, .7, a[i * 4 + 3] / 255 + (n1[i] - .5) * .34) * (1 - smooth(1 - o.wear, 1.13 - o.wear, n)) * (.8 + .2 * n1[i]) * 255;
    }
    f.putImageData(m, 0, 0);
    const c = cv(w, h), x = c.getContext('2d'), grey = (v) => { const g = Math.round(v * 255); x.fillStyle = `rgb(${g},${g},${g})`; x.fillRect(0, 0, w, h); };
    const put = (im, b) => x.drawImage(im, (b.ox - area.x) * q, (b.oy - area.y) * q, b.w * q, b.h * q);
    put(img, box); x.globalCompositeOperation = 'color'; grey(.5);       // only its light
    x.globalCompositeOperation = 'color-dodge'; grey(o.dodge);
    x.globalCompositeOperation = 'lighter'; grey(o.lift);
    x.globalCompositeOperation = 'multiply'; x.fillStyle = o.color; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'destination-in'; x.drawImage(flat, 0, 0);
    if (o.cracks) { x.globalCompositeOperation = 'destination-out'; x.globalAlpha = o.open; put(o.cracks, o.net); x.globalAlpha = 1; }
    x.globalCompositeOperation = 'source-over';
    return c;
  }
  /** part, p, s: the crop (photo point p on screen point s). box: the words, in parts of the screen. wall: its colour (to choose the colour for the cracks).
      own: the cracks are in the photo itself. If not, only the letters are cracked. */
  const SPOTS = {
    wide08: { own: true, wall: '#C8452B', tone: 'light', o: { dodge: .52, lift: .06, wear: .2, open: .75 },
      phone: { part: .31, p: [.555, .4], s: [.5, .44], box: [.05, .075, .9, .27] }, laptop: { part: 1, p: [.5, .6], s: [.5, .6], box: [.03, .1, .94, .36] } },
    walk03: { wall: '#4F6F6E', tone: 'light', o: { dodge: .6, lift: .3, wear: .16, open: .8 },
      phone: { part: .29, p: [.59, .3], s: [.5, .33], box: [.27, .185, .66, .215], short: true }, laptop: { part: 1, p: [.5, .3], s: [.5, .32], box: [.565, .19, .21, .26], short: true } },
    road01: { wall: '#0E5D5C', tone: 'light', o: { dodge: .6, lift: .3, wear: .2, open: .8 },
      phone: { part: .31, p: [.68, .35], s: [.5, .38], box: [.05, .085, .9, .33] }, laptop: { part: 1, p: [.5, .4], s: [.5, .42], box: [.24, .1, .5, .46] } }
  };
  App.add('landing', 'cracks', {
    css: K.css(P, `${P} .rub{position:absolute;inset:0;z-index:4;touch-action:none}`),
    mount(ctx) {
      const W = ctx.W, H = ctx.H, q = Math.min(window.devicePixelRatio || 1, 1.5), T = ctx.T;
      const page = K.page(ctx, { hint: 'Touch the wall', line: K.sub() });
      let lines = [K.line([['Push here,\n{me}', 'Push here']]), K.line([['{me},\nthat counts', 'That counts']]), K.line([['Lean on it,\n{me}', 'Lean on it']])], n = Math.floor(Math.random() * 3), now = null;
      const rub = ctx.el('<div class="rub"></div>'), letters = ctx.el('<span class="d" style="position:absolute;visibility:hidden">x</span>');
      page.me.append(rub, letters);
      /** The colour that is seen best beside the wall and the paint. */
      const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
      const away = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) / 441; };
      const pick = (wall, paint, own) => [T.pop, T.alt, T.bg, T.bg2, T.line, T.ink].map((c) => {
        const v = rgb(c), rich = (Math.max(...v) - Math.min(...v)) / 255 * .4, far = own ? away(c, wall) : Math.min(away(c, wall), away(c, paint));
        return { c, s: far + rich - (App.kit.lum(c) < .13 ? .3 : 0) };
      }).sort((a, b) => b.s - a.s)[0].c;

      function wall(name) {
        const all1 = SPOTS[name], spot = all1.phone, box = ctx.el('<div class="pic"></div>');
        page.pic.before(box);
        const live = ctx.live(box, { photo: name, ...aim(name, W, H, spot) });
        const room = { x: spot.box[0] * W, y: spot.box[1] * H, w: spot.box[2] * W, h: spot.box[3] * H }, pad = 12, area = { x: room.x - pad, y: room.y - pad, w: room.w + 2 * pad, h: room.h + 2 * pad };
        const paint = all1.tone === 'dark' ? page.t.dim : page.t.lit, colour = pick(all1.wall, paint, all1.own);
        const holder = ctx.el('<div></div>'), top = cv(area.w * q, area.h * q), x = top.getContext('2d');
        // the colour in the cracks: C = all of it, R = where it has come to, F = what is seen
        const F = cv(W, H), fx = F.getContext('2d'), C = cv(W, H), cx = C.getContext('2d'), R = cv(W / 2, H / 2), rx = R.getContext('2d');
        const me = { live, box, gone: false };
        let net = null, map = null, layer = null, front = [], seen = null, rows = 1, rowH = 0, running = false;
        const img = new Image(), crack = new Image(); img.crossOrigin = crack.crossOrigin = 'anonymous';
        img.src = ctx.img(name, 'bg');
        crack.src = more(all1.own ? 'cracks-' + name : 'cracks');
        const got = (i) => (i.decode ? i.decode().catch(() => {}) : null);
        const ready = Promise.all([live.ready, got(img), inTime(ctx, got(crack), 1200), inTime(ctx, document.fonts && document.fonts.load ? document.fonts.load(fontOf(letters).at(40), 'Push here') : null, 900)]);

        me.write = (text, slow) => {
          if (!img.naturalWidth || !me.at || me.gone) return;
                    const f = fontOf(letters);
          x.font = f.at(100); if ('letterSpacing' in x) x.letterSpacing = f.space * 100 + 'px';
          const wide = (t) => x.measureText(t).width, lead = Math.max(f.lead, .86), b = breakLines(text, room.w * .985, room.h * .97, wide, wide('n n') - wide('nn'), lead), s = b.size;
          const draw = (thick) => (c) => {
            c.font = f.at(s); c.lineJoin = 'round'; c.lineWidth = thick || s * .016; if ('letterSpacing' in c) c.letterSpacing = f.space * s + 'px';
            b.rows.forEach((r, i) => { const y = pad + s * (lead * (i + .5) + .33); c.fillText(r, pad + 1, y); if (thick || f.weight < 600) c.strokeText(r, pad + 1, y); });
          };
          rows = b.rows.length; rowH = lead * s;
          net = all1.own ? me.at.box : (() => { const w = Math.max(area.w * 1.7, area.h * 2.3); return { ox: area.x - w * .12, oy: area.y - w * .06, w, h: w * 2 / 3 }; })();
          layer = painted(draw(0), area, img, me.at.box, q, { ...all1.o, open: all1.o.open * smooth(30, 84, s), color: paint, cracks: crack.naturalWidth ? crack : null, net });
          // colour of the cracks
          cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, W, H);
          if (crack.naturalWidth) {
            cx.drawImage(crack, net.ox, net.oy, net.w, net.h);
            if (all1.own) cx.drawImage(crack, net.ox, net.oy, net.w, net.h);
            else { const near = cv(area.w, area.h), nx = near.getContext('2d'); nx.fillStyle = nx.strokeStyle = '#000'; draw(Math.max(5, s * .05))(nx); cx.globalCompositeOperation = 'destination-in'; cx.drawImage(near, area.x, area.y); }
            cx.globalCompositeOperation = 'source-in'; cx.fillStyle = colour; cx.fillRect(0, 0, W, H);
          }
          if (slow && !ctx.reduced) roll(1400); else { x.clearRect(0, 0, top.width, top.height); x.drawImage(layer, 0, 0); }
          show();
        };
        /** Little room: the line that gets biggest, also one without the name. */
        function shortest(r) {
          const f = fontOf(letters), e = (App.lines || {})['land.cracks.big'], list = [...lines, ...((e && e.f) || [])];
          x.font = f.at(100);
          const wide = (t) => x.measureText(t).width;
          return list.map((t) => ({ t, s: breakLines(t, r.w, r.h, wide, wide('n n') - wide('nn'), Math.max(f.lead, .86)).size })).sort((a, b) => b.s - a.s)[n++ % 2].t;
        }
        /** A broad brush paints line after line. */
        function roll(ms) {
          const t0 = performance.now(), soft = 34 * q, it = layer;
          ctx.raf((t) => {
            if (me.gone || it !== layer) return false;
            const p = clamp((t - t0) / ms, 0, 1);
            x.clearRect(0, 0, top.width, top.height);
            for (let i = 0; i < rows; i++) {
              const r = smooth(i / rows, (i + 1.1) / rows, p), y0 = (pad + rowH * i - (i ? 0 : pad)) * q, y1 = (rowH + (i ? 0 : pad) + (i === rows - 1 ? pad * 3 : 0)) * q;
              if (!r) continue;
              x.save(); x.beginPath();                  // the brush has three rough ends
              for (let k = 0; k < 7; k++) x.rect(0, y0 + y1 * k / 7, r * (top.width + soft * 2) - soft * (1 + .9 * Math.sin(k * 2.4 + i)), y1 / 7 + 1);
              x.clip(); x.drawImage(layer, 0, 0); x.restore();
            }
            return p < 1;
          });
        }
        function show() {
          fx.globalCompositeOperation = 'source-over'; fx.clearRect(0, 0, W, H); fx.drawImage(R, 0, 0, W, H);
          fx.globalCompositeOperation = 'source-in'; fx.drawImage(C, 0, 0);
        }

        // ---- colour runs along the cracks
        const GW = 360, ROUND = []; let GH = 240;
        for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (u || v) ROUND.push([v * GW + u, Math.max(Math.abs(u), Math.abs(v))]);   // small gaps in a crack are jumped
        function readNet() {
          if (map || !crack.naturalWidth) return;
          GH = Math.round(GW * crack.naturalHeight / crack.naturalWidth);
          const c = cv(GW, GH), g = c.getContext('2d', { willReadFrequently: true });
          g.drawImage(crack, 0, 0, GW, GH);
          map = new Uint8Array(GW * GH); seen = new Uint8Array(GW * GH);
          try { const d = g.getImageData(0, 0, GW, GH).data; for (let i = 0; i < map.length; i++) map[i] = d[i * 4 + 3] > 30 ? 1 : 0; } catch (e) { map.fill(1); }   // no reading allowed: it spreads like water
        }
        const dot = cv(24, 24), dg = dot.getContext('2d'), gr = dg.createRadialGradient(12, 12, 0, 12, 12, 12);
        gr.addColorStop(0, '#000'); gr.addColorStop(.55, 'rgba(0,0,0,.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); dg.fillStyle = gr; dg.fillRect(0, 0, 24, 24);
        /** The finger at x, y (screen). far = how many steps the colour runs. */
        me.touch = (sx, sy, far) => {
          readNet();
          if (!map || !net) return;
          const cell = net.w / GW, gx = Math.round((sx - net.ox) / cell), gy = Math.round((sy - net.oy) / cell), r = Math.ceil(15 / cell);
          for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
            const u = gx + dx, v = gy + dy, i = v * GW + u;
            if (u < 1 || v < 1 || u > GW - 2 || v > GH - 2 || dx * dx + dy * dy > r * r || !map[i]) continue;
            if (seen[i] < far) { seen[i] = far; front.push(i, far); }
          }
          if (!running && front.length) flow();
        };
        function flow() {
          running = true;
          ctx.raf(() => {
            if (me.gone || !front.length) { running = false; return false; }
            const cell = net.w / GW, d = Math.max(4, cell * 3.1), next = [];
            for (let k = 0; k < front.length; k += 2) {
              const i = front[k], left = front[k + 1], x0 = (net.ox + (i % GW + .5) * cell) / 2, y0 = (net.oy + ((i / GW | 0) + .5) * cell) / 2;
              rx.drawImage(dot, x0 - d / 2, y0 - d / 2, d, d);
              if (left < 2) continue;
              for (const [o, cost] of ROUND) { const j = i + o; if (j > 0 && j < map.length && map[j] && seen[j] < left - cost) { seen[j] = left - cost; next.push(j, left - cost); } }
            }
            front = next.length > 5000 ? next.slice(0, 5000) : next;
            show();
          });
        }

        me.end = () => { me.gone = true; if (live.stop) live.stop(); box.remove(); };
        me.up = ready.then(() => {
          if (!ctx.alive || me.gone) return;
          const at = me.at = onPhoto(ctx, live, holder), put = (c, a) => Object.assign(c.style, { position: 'absolute', left: at.x(a.x) + 'px', top: at.y(a.y) + 'px', width: a.w * at.u + 'px', height: a.h * at.u + 'px' });
          put(top, area); put(F, { x: 0, y: 0, w: W, h: H });
          holder.append(top, F);
          me.write(spot.short ? shortest(room) : lines[n++ % lines.length], true);
          // the colour comes by itself in one place, so everybody sees that the wall can be touched
          for (const [ms, u, v, far] of [[ctx.reduced ? 0 : 1700, .74, .62, 30], [1750, .82, .8, 24], [5200, .3, .3, 26], [5250, .4, .6, 20]]) ctx.after(ms, () => { if (me === now && !me.used) me.touch(area.x + area.w * u, area.y + area.h * v, far); });
        });
        now = me;
        page.pic.style.display = 'none';
      }
      wall(nextOf(ctx, SPOTS));
      let last = null;
      const hit = (e, far) => { now.used = true; page.me.classList.add('used'); now.touch(e.clientX, e.clientY + ctx.root.scrollTop, far); };
      ctx.on(rub, 'pointerdown', (e) => { last = [e.clientX, e.clientY]; hit(e, 44); });
      ctx.on(rub, 'pointermove', (e) => {
        if (e.pointerType === 'touch' && !last) return;
        if (last && Math.hypot(e.clientX - last[0], e.clientY - last[1]) < 12) return;
        last = [e.clientX, e.clientY];
        hit(e, e.buttons ? 30 : 13);
      });
      for (const t of ['pointerup', 'pointercancel', 'pointerleave']) ctx.on(rub, t, () => { last = null; });

    }
  });
})();
