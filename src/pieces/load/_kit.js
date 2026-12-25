import { App } from '../../stage/app';
/* Loading screens: about three seconds. At the end stand the name of the app and its slogan (src/app/name.ts), then they open onto the app that is already there. */
App.loadKit = {
  /** fn(p 0..1) for ms, then the next one. The last one opens the screen: it waits until the page behind it stands there (App.standing), then the screen closes.
      With less motion nothing moves: the finished picture stands for a moment. If a drawing fails, the screen still goes away.
      A tap skips what is left. */
  run(ctx, ...parts) { ctx.on(ctx.root, 'pointerdown', () => { ctx.skip = true; }); this.all(ctx, parts).catch((e) => App.fail('load', e)).then(() => ctx.close()); },
  async all(ctx, parts) {
    const open = parts.pop(), still = ctx.reduced;
    for (const [ms, fn] of parts) await (still ? fn(1) : this.play(ctx, ms, fn));
    await Promise.all([App.standing(), still && new Promise((ok) => ctx.after(1300, ok))]);
    ctx.opens = true;
    if (!still && ctx.alive) await this.play(ctx, ...open);
  },
  play: (ctx, ms, fn) => new Promise((done) => { const t0 = performance.now(); fn(0); ctx.raf((t) => { const p = ctx.skip && !ctx.opens ? 1 : Math.min(1, Math.max(0, (t - t0) / ms)); fn(p); if (p >= 1) { done(); return false; } return true; }); }),
  io: (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(2 - 2 * p, 3) / 2), out: (p) => 1 - Math.pow(1 - p, 3),
  part: (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a))),
  /** The name, and the slogan just as wide below it. width in px. Give it a place with `style`. */
  title(ctx, width, style) {
    const el = ctx.el(`<div class="load-title" style="position:absolute;width:${width}px;${style}"><p class="d" style="margin:0;white-space:nowrap;line-height:.86">${ctx.esc(App.name)}</p><p class="d" style="margin:.5em 0 0;white-space:nowrap;line-height:1">${ctx.esc(App.slogan)}</p></div>`);
    ctx.root.append(el);
    const fit = () => { ctx.fit(el.firstChild, width); ctx.fit(el.lastChild, width); };
    fit(); ctx.lettersReady().then(() => ctx.alive && fit());
    return el;
  },
  photo(ctx, name, x, y) { const i = ctx.el(`<img alt="" src="${ctx.img(name, 'full')}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:${x} ${y}">`); return i; }
};
