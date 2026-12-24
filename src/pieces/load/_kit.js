import { App } from '../../stage/app';
/* Loading screens: about two seconds, then they open onto the app that is already there. */
App.loadKit = {
  /** fn(p 0..1) for ms, then the next one. The last one closes the screen. */
  async run(ctx, ...parts) {
    if (ctx.reduced) { ctx.after(500, ctx.close); return; }
    for (let [ms, fn] of parts) await new Promise((done) => { const t0 = performance.now(); ms *= App.slow || 1; fn(0); ctx.raf((t) => { const p = Math.min(1, Math.max(0, (t - t0) / ms)); fn(p); if (p >= 1) { done(); return false; } return true; }); });
    ctx.close();
  },
  io: (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(2 - 2 * p, 3) / 2), out: (p) => 1 - Math.pow(1 - p, 3),
  part: (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a))),
  photo(ctx, name, x, y) { const i = ctx.el(`<img alt="" src="${ctx.img(name, 'full')}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:${x} ${y}">`); return i; },
  /** The photo with its horizon (line, part of its height) on `at` px of the screen, never an empty edge. */
  level(ctx, s, at) {
    const { W, H } = ctx, f = App.photos[s.photo], k = Math.max(W / f.w, H / f.h, at / (f.h * s.line), (H - at) / (f.h * (1 - s.line))) * 1.01, w = f.w * k, h = f.h * k;
    const x = Math.min(0, Math.max(W - w, W / 2 - s.x * w));
    return ctx.el(`<img alt="" src="${ctx.img(s.photo)}" style="position:absolute;left:${x}px;top:${at - s.line * h}px;width:${w}px;height:${h}px">`);
  },
  word(ctx, text, w, h) { const n = ctx.el(`<p class="d" style="position:absolute;margin:0;white-space:nowrap;left:0;top:0">${ctx.esc(text)}</p>`); ctx.root.append(n); ctx.fit(n, w, h); return n; }
};
