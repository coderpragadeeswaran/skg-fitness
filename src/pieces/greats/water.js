import { App } from '../../stage/app';
import './_kit';
/* Written in water: the sentence is wet on dry ground, the thin parts dry first. Your finger is wet too. */

App.add('greats', 'water', {
  css: App.greatKit.css('water') + `
.v-greats-water{touch-action:none}
.v-greats-water .in{color:var(--lite)}
.v-greats-water .dry{background:rgb(255 255 255)}
.v-greats-water canvas{position:absolute;left:0;top:0;pointer-events:none}
.v-greats-water .wipe{width:100%;height:100%;opacity:.42}
.v-greats-water .q{position:absolute;font-weight:max(620,var(--d-w));opacity:0}
.v-greats-water .foot{top:58%;background:linear-gradient(rgb(0 0 0/0),rgb(0 0 0/.78) 62%)}
.v-greats-water .by{position:absolute;left:24px;right:96px;bottom:calc(20px + env(safe-area-inset-bottom))}
`,
  mount(ctx) {
    const K = App.greatKit, g = ctx.great, W = ctx.W, H = ctx.H, phone = ctx.device === 'phone';
    const left = phone ? 26 : Math.round(W * .08), top = Math.round(H * (phone ? .17 : .16)), w = phone ? W - 52 : Math.min(800, W * .6);
    const ui = K.open(ctx, `<div class="fill slab"><div class="fill dry" style="opacity:.2"></div><canvas class="wipe"></canvas><canvas class="wet"></canvas><p class="q d"></p></div><div class="fill foot"></div>${K.by(g)}`, leave);
    const slab = ui.$('.slab'), q = ui.$('.q'), wet = ui.$('.wet'), wipe = ui.$('.wipe'), by = ui.$('.by');
    const stone = K.place(ctx, 'ride04', phone ? [.66, .54] : [.5, .6], phone ? 1.5 : 1);
    slab.prepend(stone);
    q.style.cssText = `left:${left}px;top:${top}px;width:${w}px`;
    K.words(q, g.line, w, H * .4, g.line.length < 20 ? (phone ? 56 : 84) : (phone ? 38 : 54), (x) => `<span class="w">${x}</span>`);

    K.move(ctx, slab, [{ opacity: 0, transform: 'scale(1.035)' }, { opacity: 1, transform: 'scale(1.03)' }], 380);
    ctx.after(400, () => K.move(ctx, slab, [{ transform: 'scale(1.03)' }, { transform: 'scale(1)' }], 12000, 'linear'));
    K.move(ctx, by, [{ opacity: 0 }, { opacity: 1 }], 400, 'io', 1900);

    // bright, dry ground in every theme: measured, then a thin layer of dust
    const dust = () => {
      try {
        const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
        c.width = c.height = 12;
        x.drawImage(stone, stone.naturalWidth * .3, stone.naturalHeight * .3, stone.naturalWidth * .4, stone.naturalHeight * .28, 0, 0, 12, 12);
        const d = x.getImageData(0, 0, 12, 12).data;
        let sum = 0;
        for (let i = 0; i < d.length; i += 4) sum += d[i] * .21 + d[i + 1] * .72 + d[i + 2] * .07;
        const v = sum / 144;
        ui.$('.dry').style.opacity = Math.max(.06, Math.min(.42, (158 - v) / (255 - v))).toFixed(2);
      } catch (e) { /* keep the .2 */ }
    };
    if (stone.complete && stone.naturalWidth) dust(); else ctx.on(stone, 'load', dust);

    let paint = null, start = 0, dry = 0, drying = 0, still = false;
    const cs = getComputedStyle(q), font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const fonts = document.fonts && document.fonts.load ? document.fonts.load(font, g.line).catch(() => {}) : Promise.resolve();
    Promise.race([fonts, new Promise((ok) => ctx.after(350, ok))]).then(() => {
      if (!ctx.alive) return;
      paint = soak(q, wet, font, left, top, phone);
      start = performance.now() - (ctx.reduced ? 9000 : 0);
    });
    ctx.raf((t, dt) => {
      dryFinger(t);
      if (!paint) return;
      const age = performance.now() - start;
      if (drying) dry = Math.min(2, dry + dt / drying * 2);
      if (age > 4200 && !drying) { if (!still) { still = true; paint(age, 0); } return; }
      paint(age, dry);
    });
    const hold = 1900 + K.read(g.line);
    ctx.after(hold, () => { drying = 2600; });
    ui.stay(hold + 2300);

    // a wet finger
    const s = .5, fx = wipe.getContext('2d');
    wipe.width = W * s; wipe.height = H * s;
    let last = null, wetUntil = 0, lastDry = 0;
    ctx.on(ctx.root, 'pointermove', (e) => {
      if (e.pointerType === 'mouse' && !e.buttons) { last = null; return; }
      const p = [e.clientX * s, e.clientY * s];
      if (last && fx) {
        fx.lineCap = 'round';
        fx.strokeStyle = 'rgb(0 0 0)';
        for (let i = 0; i < 5; i++) {
          const o = (i - 2) * 3.1;
          fx.lineWidth = 5 + Math.random() * 5;
          fx.beginPath(); fx.moveTo(last[0] + o, last[1] + o * .4); fx.lineTo(p[0] + o + Math.random() * 2, p[1] + o * .4); fx.stroke();
        }
        wetUntil = performance.now() + 6000;
      }
      last = p;
    });
    ctx.on(ctx.root, 'pointerdown', (e) => { last = [e.clientX * s, e.clientY * s]; });
    ctx.on(ctx.root, 'pointerup', () => { last = null; });
    function dryFinger(t) {
      if (!fx || performance.now() > wetUntil || t - lastDry < 90) return;
      lastDry = t;
      fx.globalCompositeOperation = 'destination-out';
      fx.fillStyle = 'rgb(0 0 0/.035)';
      fx.fillRect(0, 0, wipe.width, wipe.height);
      fx.globalCompositeOperation = 'source-over';
    }

    /* The rest dries at once, then the page is back. */
    function leave() {
      drying = dry > 1 ? 500 : 750;
      K.move(ctx, by, { opacity: 0 }, 260);
      return K.move(ctx, ui.box, { opacity: 0 }, 460, 'io', dry > 1 ? 250 : 480);
    }

    /* Prepares the wet words. Gives back paint(ms since the start, dry 0..2). */
    function soak(q, c, font, x0, y0, phone) {
      const pad = 26, r = phone ? 1.5 : 1, bw = q.offsetWidth + pad * 2, bh = q.offsetHeight + pad * 2;
      const w = Math.max(2, Math.round(bw * r)), h = Math.max(2, Math.round(bh * r)), n = w * h;
      c.width = w; c.height = h;
      c.style.cssText = `left:${x0 - pad}px;top:${y0 - pad}px;width:${bw}px;height:${bh}px`;
      const x = c.getContext('2d', { willReadFrequently: true });
      if (!x || !x.getImageData) return () => {};
      const from = new Float32Array(n).fill(1e9), words = [...q.querySelectorAll('.w')];
      const each = Math.min(420, 1650 / words.length);
      x.font = font; x.textBaseline = 'alphabetic';
      words.forEach((el, i) => {
        const box = { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight };
        const m = x.measureText(el.textContent), up = m.fontBoundingBoxAscent || box.height * .8;
        x.setTransform(r, 0, 0, r, 0, 0);
        x.translate(box.left + pad, box.top + pad + up);
        x.scale(m.width ? box.width / m.width : 1, 1);
        x.fillText(el.textContent, 0, 0);
        const a = Math.max(0, Math.floor((box.left + pad - 9) * r)), b = Math.min(w, Math.ceil((box.left + pad + box.width + 9) * r));
        const u = Math.max(0, Math.floor((box.top + pad - 6) * r)), d = Math.min(h, Math.ceil((box.top + pad + box.height + 6) * r));
        for (let py = u; py < d; py++) for (let px = a; px < b; px++) { const v = i * each + (px - a) / (b - a) * each * 1.3; if (v < from[py * w + px]) from[py * w + px] = v; }
      });
      // drops that fell beside the words
      x.setTransform(r, 0, 0, r, 0, 0);
      let seed = 7;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(rnd() * bw, pad * .4 + rnd() * (bh - pad * .6), .7 + rnd() * rnd() * 3.2, 0, 7); x.fill(); }
      const img = x.getImageData(0, 0, w, h), ink = new Float32Array(n);
      for (let i = 0; i < n; i++) { ink[i] = img.data[i * 4 + 3] / 255; if (ink[i] && from[i] > 1e8) from[i] = 500 + (i % w) / w * 900; }
      const blur = (src, k) => {
        const a = new Float32Array(n), b = new Float32Array(n), m = 1 / (2 * k + 1);
        for (let y = 0; y < h; y++) { let s = 0; for (let i = -k; i <= k; i++) s += src[y * w + Math.max(0, Math.min(w - 1, i))]; for (let i = 0; i < w; i++) { a[y * w + i] = s * m; s += src[y * w + Math.min(w - 1, i + k + 1)] - src[y * w + Math.max(0, i - k)]; } }
        for (let i = 0; i < w; i++) { let s = 0; for (let y = -k; y <= k; y++) s += a[Math.max(0, Math.min(h - 1, y)) * w + i]; for (let y = 0; y < h; y++) { b[y * w + i] = s * m; s += a[Math.min(h - 1, y + k + 1) * w + i] - a[Math.max(0, y - k) * w + i]; } }
        return b;
      };
      const noise = (step) => {
        const gw = Math.ceil(w / step) + 2, grid = Float32Array.from({ length: gw * (Math.ceil(h / step) + 2) }, rnd), out = new Float32Array(n);
        for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) {
          const gx = i / step, gy = y / step, a = gx | 0, b = gy | 0, fx = gx - a, fy = gy - b, k = b * gw + a;
          out[y * w + i] = (grid[k] * (1 - fx) + grid[k + 1] * fx) * (1 - fy) + (grid[k + gw] * (1 - fx) + grid[k + gw + 1] * fx) * fy;
        }
        return out;
      };
      const edge = blur(ink, Math.max(1, Math.round(r))), thick = blur(blur(ink, Math.round(4 * r)), Math.round(4 * r)), a = noise(3 * r), b = noise(17 * r), use = [];
      for (let i = 0; i < n; i++) if (edge[i] > .02) use.push(i);
      const out = x.createImageData(w, h), o = out.data, late = each * words.length;
      return (age, dry) => {
        for (const i of use) {
          const since = age - from[i];
          let v = 0, shine = 0;
          if (since > 0) {
            const soaked = Math.min(1, since / 170), grain = a[i] * .34 + b[i] * .3;
            v = (edge[i] * 1.75 - grain - dry * (1.25 - thick[i] * .7 - from[i] / late * .3 + b[i] * .5)) * 2.4 * soaked;
            v = v < 0 ? 0 : v > 1 ? 1 : v;
            const lip = edge[Math.max(0, i - w - 1)] - edge[Math.min(n - 1, i + w + 1)];              // the light comes from above left
            if (lip > 0) shine = lip * v * (.35 + 1.1 * Math.exp(-since / 1500));
          }
          const dark = v * .7, light = shine > .85 ? .85 : shine, alpha = dark + light * (1 - dark), k = i * 4;
          o[k] = o[k + 1] = o[k + 2] = alpha ? 255 * light / alpha : 0;
          o[k + 3] = alpha * 255;
        }
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.putImageData(out, 0, 0);
      };
    }
  }
});
