import { App } from '../../stage/app';
import './_kit';
/* Landing "Through the gap": one word at the left edge, one at the right. The runner goes through between them. Press the button and the gap closes. */
(() => {
  const K = App.landKit, P = '.v-landing-gap';
  App.add('landing', 'gap', {
    css: K.css(P, `${P} .big{will-change:transform;z-index:1;line-height:.8}`),
    mount(ctx) {
      const { W, H } = ctx, phone = ctx.device === 'phone', page = K.page(ctx, { hint: 'Push them together', top: 'dark', line: K.sub(), go: () => { hold = 1; p1 = 1; return new Promise((r) => ctx.after(620, r)); } });
      const cam = App.kit.aim('tall03', W, H, phone ? { p: [.572, .372], s: [.5, .4], part: .62 } : { p: [.572, .372], s: [.5, .42], part: .9 });
      const words = K.line([['Ready,|{me}?', 'Right|now?'], ['Right now,|{me}?', 'Same|time?'], ['Coming,|{me}?', 'Ready|or not']]).split('|');
      const live = ctx.live(page.pic, { photo: 'tall03', ...cam, fx: 'sun', drift: 'none', depth: 0, hand: false });
      page.seenOn(live);
      const run = live.rect ? live.rect('person') : { x: W * .4, w: W * .2 }, tall = H * (phone ? .54 : .7), y = H * (phone ? .115 : .07);
      // each word stands upright along its own edge, from the ground up
      const make = (text, right) => {
        const n = ctx.el('<p class="d big"></p>'); page.pic.append(n);
        if (!phone) {                                   // laptop: they lie on one line, left and right of the runner
          const b = App.kit.big(ctx, n, text, W * .37, H * .4, 1);
          Object.assign(n.style, { color: page.t.dim, mixBlendMode: 'multiply', lineHeight: '1', left: right ? W * .605 + 'px' : W * .395 - b.width + 'px', top: H * .3 - b.size * .5 + 'px' });
          n._at = (p) => { n.style.transform = `translateX(${((right ? -1 : 1) * p * W * .095).toFixed(1)}px)`; };
          return n;
        }
        const b = App.kit.big(ctx, n, text, tall, W * .4, 1), wide = b.size * .82;
        n.style.color = page.t.dim; n.style.mixBlendMode = 'multiply'; n.style.lineHeight = '1';
        n.style.width = b.width + 'px'; n.style.height = b.size + 'px';
        n.style.transformOrigin = '0 0';
        n._at = (p) => { const edge = right ? W + b.size * .1 - p * (W / 2 - wide * .04) : -b.size * .1 + p * (W / 2 - wide * .04);
          n.style.transform = right ? `translate(${edge.toFixed(1)}px,${(y + (tall - b.width) / 2).toFixed(1)}px) rotate(90deg)` : `translate(${edge.toFixed(1)}px,${(y + tall - (tall - b.width) / 2).toFixed(1)}px) rotate(-90deg)`; };
        return n;
      };
      const two = [make(words[0], false), make(words[1], true)];
      let p = -.34, p1 = 0, hold = 0;
      const draw = () => two.forEach((n) => n._at(p));
      if (ctx.reduced) p = 0;
      draw();
      if (!ctx.reduced) ctx.raf((t, dt) => { const goal = hold ? p1 : 0; p += (goal - p) * Math.min(1, dt / (hold ? 150 : 420)); draw(); });
      page.drag((dx, dy, x, yy, what) => { if (what === 'up') hold = 0; else { hold = 1; p1 = Math.max(0, Math.min(1, Math.abs(dx) / (W * .5))); } });
      return () => run && live.stop && live.stop();
    }
  });
})();
