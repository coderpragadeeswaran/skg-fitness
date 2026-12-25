import { App } from './app';
/* App.kit: ready parts for pages that are one strong photo with letters inside it (wall, finish, move, load use them).
   kit.picture(ctx, host, scene, text, opts)  a living photo with the big words BEHIND the person, painted with the photo's own light
   kit.big(ctx, node, text, w, h)             real text, 1 to 3 lines, as big as the box allows
   kit.tones(ctx)                             { lit, dim } the lightest and the darkest colour of the theme, for words on photos
   kit.scenes(page)                           a scene for every photo of a page (never repeats: kit.scene(ctx, page))
   kit.aim(photo, W, H, {p, s, part})         camera: photo point p stands on screen point s, `part` of the photo's width is seen
   kit.pick(ctx, fn)                          lets the person choose an own photo or a selfie; stays on the phone; fn(address)
   kit.onPhoto(ctx, live, node)               node lies ON the photo and moves with it */
App.kit = (() => {
  const lum = (h) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * .3 + ((n >> 8) & 255) * .59 + (n & 255) * .11) / 255; };
  const kit = { lum };
  kit.tones = (ctx) => { const T = ctx.T, t = [T.bg, T.bg2, T.ink, T.popInk, T.altInk, T.pop].sort((a, b) => lum(b) - lum(a));
    return { lit: lum(t[0]) > .8 ? t[0] : App.mix('#FFFFFF', t[0], .7), dim: t[t.length - 1] }; };

  function lines(text, w, h, len, gap, lead, max) {
    const wish = text.split('\n').map((r) => r.trim().split(/\s+/)), words = wish.flat(), n = words.length, width = words.map(len);
    let mask = 0, at = 0, best = null;
    for (const r of wish.slice(0, -1)) { at += r.length; mask |= 1 << (at - 1); }
    for (let m = 0; m < 1 << Math.min(n - 1, 12); m++) {
      const rows = [[]], wide = [0]; let ugly = 1;
      for (let i = 0; i < n; i++) {
        if (i && (m >> (i - 1)) & 1) { rows.push([]); wide.push(0); if (/,/.test(text) && !/[,.?!]$/.test(words[i - 1])) ugly = .82; }
        const j = rows.length - 1;
        wide[j] += width[i] + (rows[j].length ? gap : 0);
        rows[j].push(words[i]);
      }
      if (rows.length > max) continue;
      const size = Math.min(w * 100 / Math.max(...wide), h / (rows.length * lead)), score = size * ugly * (mask && m === mask ? 1.25 : 1);
      if (!best || score > best.score) best = { score, size, rows: rows.map((r) => r.join(' ')), wide: wide.map((x) => x * size / 100) };
    }
    return best;
  }
  kit.big = (ctx, node, text, w, h, max) => {
    const words = text.split(/\s+/), probe = ctx.el('<span class="d" style="position:absolute;visibility:hidden;font-size:100px;white-space:nowrap;left:0;top:0"></span>');
    probe.innerHTML = words.map((x) => `<span style="display:inline-block">${ctx.esc(x)}</span>`).join('') + '<span style="display:inline-block">n n</span><span style="display:inline-block">nn</span>';
    ctx.root.append(probe);
    const k = [...probe.children].map((s) => s.offsetWidth || s.textContent.length * 50), size = {}, lead = Math.max(.86, parseFloat(getComputedStyle(probe).lineHeight) / 100 || 1);
    probe.remove();
    words.forEach((x, i) => { size[x] = k[i]; });
    const b = lines(text, w, h, (x) => size[x] || 50, k[words.length] - k[words.length + 1], lead, max || 3);
    node.innerHTML = b.rows.map((r) => `<span style="display:block">${ctx.esc(r)}</span>`).join(' ');
    node.classList.add('cracked'); // one look paints cracks into these words (src/css/cracks.css)
    node.style.fontSize = b.size.toFixed(1) + 'px';
    node.style.lineHeight = lead;
    node.style.paddingBottom = App.T.big ? '.25em' : ''; // the font of the guide has longer tails, the paint must reach them
    return Object.assign(b, { lead, width: Math.max(...b.wide), height: b.rows.length * lead * b.size });
  };
  kit.aim = (photo, W, H, spec) => {
    const f = App.photos[photo], cover = Math.max(W / f.w, H / f.h), k = Math.max(cover * 1.045, W / (f.w * spec.part));
    return { zoom: k / cover, pos: [spec.p[0] + (.5 - spec.s[0]) * W / (k * f.w), spec.p[1] + (.5 - spec.s[1]) * H / (k * f.h)] };
  };

  /** One scene for every photo that belongs to a page: landing | home | finish | wall ... (photoPlan.js) */
  kit.scenes = (page) => App.plan[page].map((photo) => App.sceneList.find((s) => s.photo === photo)).filter(Boolean);
  kit.scene = (ctx, page, ok) => { const set = new Set(kit.scenes(page).map((s) => s.id)); return ctx.nextScene((s) => set.has(s.id) && (!ok || ok(s))); };

  /** The letters take a little of the photo's own light: painted, not pasted. Only light words. */
  kit.paint = (ctx, live, node, photo) => {
    if (!(window.CSS && CSS.supports && CSS.supports('mask-mode', 'luminance'))) return;
    const a = live.px([0, 0]), b = live.px([1, 1]), x = parseFloat(node.style.left) || 0, y = parseFloat(node.style.top) || 0;
    Object.assign(node.style, { maskImage: `linear-gradient(rgba(0,0,0,.78),rgba(0,0,0,.78)),url("${ctx.img(photo, 'bg')}")`, maskMode: 'alpha,luminance', maskComposite: 'add', maskRepeat: 'no-repeat',
      maskSize: `100% 100%,${b[0] - a[0]}px ${b[1] - a[1]}px`, maskPosition: `0 0,${a[0] - x}px ${a[1] - y}px` });
  };

  /** opts: { box:{x,y,w,h} parts of the host (else the scene's own), W, H, max:lines, tone, fx, drift, hand, zoom, pos, extra:node (more things between place and person) }
      -> { live, big, words, over, tone, smallTone, small, color(tone), word(text), ready } */
  kit.picture = (ctx, host, s, text, opts) => {
    const o = opts || {}, W = o.W || host.offsetWidth || ctx.W, H = o.H || host.offsetHeight || ctx.H, dev = o.device || (W > H * 1.1 ? 'laptop' : 'phone'), v = s[dev];
    const look = App.sceneLook(s, dev, W, H, o.smallH), t = kit.tones(ctx), color = (tone) => (tone === 'dark' ? t.dim : t.lit);
    const box = o.box ? { x: o.box.x * W, y: o.box.y * H, w: o.box.w * W, h: o.box.h * H, at: o.box.at || 'top', align: o.box.align || 'left' } : look.big, tone = o.tone || look.tone;
    const words = ctx.el('<div style="position:absolute;inset:0"><div style="position:absolute;inset:0;pointer-events:none"></div><p class="d" style="position:absolute;margin:0;white-space:nowrap"></p></div>');
    const big = words.lastElementChild, over = ctx.el('<div style="position:absolute;inset:0;pointer-events:none;z-index:1"></div>');
    words.firstElementChild.style.background = look.under;
    over.style.background = look.over;
    if (o.extra) words.append(o.extra);
    const pic = { s, big, words, over, tone, smallTone: look.smallTone, small: look.small, lit: t.lit, dim: t.dim, color,
      word(x) {
        const b = kit.big(ctx, big, x, box.w, box.h, o.max);
        Object.assign(big.style, { left: box.x + (box.align === 'right' ? box.w - b.width : box.align === 'center' ? (box.w - b.width) / 2 : 0) + 'px', textAlign: box.align, color: color(tone),
          top: box.y + (box.at === 'bottom' ? box.h - b.height + b.size * (b.lead * .5 - .355) : 0) + 'px' });
        return b;
      } };
    if (text) pic.word(text);
    pic.live = ctx.live(host, { photo: s.photo, pos: o.pos || v.pos, zoom: o.zoom || v.zoom, fx: o.fx || s.fx, drift: o.drift || 'slow', hand: o.hand, text: v.behind === false ? undefined : words });
    if (v.behind === false) host.append(words);
    host.append(over);
    pic.ready = Promise.resolve(pic.live.ready).then(() => {
      if (!ctx.alive) return;
      if (text) kit.readable(ctx, pic, s.photo);
      if (tone !== 'dark' && text && !o.flat) kit.paint(ctx, pic.live, big, s.photo);
    }, () => {});
    return pic;
  };
  /** How light the photo is in one part of the screen: 144 numbers from 0 (black) to 1 (white), the darkest at the start. */
  kit.lights = (live, left, top, w, h) => {
    const img = live.bg.firstChild, b = live.box, k = img.naturalWidth / b.w, n = 12, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    c.width = c.height = n;
    if (!k) return null;
    try { x.drawImage(img, (left - b.x) * k, (top - b.y) * k, w * k, h * k, 0, 0, n, n); } catch { return null; }
    const d = x.getImageData(0, 0, n, n).data, v = [];
    for (let i = 0; i < d.length; i += 4) v.push((d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255);
    return v.sort((p, q) => p - q);
  };
  /** The middle light behind one small thing on the page. */
  kit.bright = (ctx, live, el) => {
    const r = el.getBoundingClientRect(), o = ctx.root.getBoundingClientRect(), z = o.width / ctx.W || 1, v = kit.lights(live, (r.left - o.left) / z, (r.top - o.top) / z, r.width / z, r.height / z);
    return v && v[72];
  };
  /** Looks at the photo behind the words. Light words on a light place get a soft dark veil (dark words a light one), so they can always be read. */
  kit.readable = (ctx, pic, photo) => {
    const el = pic.big, left = parseFloat(el.style.left) || 0, top = parseFloat(el.style.top) || 0, v = kit.lights(pic.live, left, top, el.offsetWidth, el.offsetHeight);
    if (!v) return;
    const bright = v[Math.floor(v.length * .8)], dark = v[Math.floor(v.length * .2)], need = pic.tone === 'dark' ? Math.max(0, .5 - dark) : Math.max(0, bright - .42);
    if (need < .03) return;
    const veil = pic.words.firstElementChild, tone = pic.tone === 'dark' ? '255,255,255' : '0,0,0', a = Math.min(.62, need * 1.15).toFixed(2), mid = top + el.offsetHeight / 2;
    veil.style.background = `radial-gradient(${el.offsetWidth * .95}px ${el.offsetHeight * 1.05}px at ${left + el.offsetWidth / 2}px ${mid}px,rgba(${tone},${a}) 35%,rgba(${tone},0) 100%)` + (veil.style.background && veil.style.background !== 'none' ? ',' + veil.style.background : '');
  };
  kit.onPhoto = (ctx, live, node) => {
    const b = live.box, u = 1; // the layer has the size of the photo on the screen
    Object.assign(node.style, { position: 'absolute', pointerEvents: 'none', left: 0, top: 0, width: '100%', height: '100%' });
    live.bg.append(node);
    return { u, x: (v) => (v - b.x) * u, y: (v) => (v - b.y) * u };
  };
  kit.pick = (ctx, fn) => {
    const i = ctx.el('<input type="file" accept="image/*" hidden>');
    ctx.root.append(i);
    ctx.on(i, 'change', () => { const f = i.files && i.files[0]; if (f) { const u = URL.createObjectURL(f); ctx.off(() => URL.revokeObjectURL(u)); fn(u, f); } i.value = ''; });
    return () => i.click();
  };
  return kit;
})();
