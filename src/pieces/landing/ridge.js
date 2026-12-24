import { App } from '../../stage/app';
import './_kit';
/* Landing "Behind the mountain": the words come up behind the ridge like the sun. Pull them up or let them sink. */
(() => {
  const K = App.landKit, P = '.v-landing-ridge';
  App.add('landing', 'ridge', {
    css: K.css(P, `
${P} .glow{position:absolute;inset:0;background:radial-gradient(90% 46% at 44% 27%,rgba(255,196,110,.75),rgba(255,190,120,.25) 55%,rgba(255,190,120,0));mix-blend-mode:soft-light;pointer-events:none}`),
    mount(ctx) {
      const { W, H } = ctx, phone = ctx.device === 'phone', page = K.page(ctx, { hint: 'Pull it up', top: 'dark', line: K.sub(), go: () => rise(-H * .5, 520).then(() => 0) });
      const s = { id: 'ridge1', photo: 'ridge1', fx: 'none', phone: { pos: [.46, .5], zoom: 1, tone: 'dark', text: {}, small: { x: 0, y: .8, w: 1 } }, laptop: { pos: [.5, .25], zoom: 1, tone: 'dark', text: {}, small: { x: 0, y: .8, w: 1 } } };
      const pic = App.kit.picture(ctx, page.pic, s, K.line([['Up for it,\n{me}?', 'Up\nfor it?'], ...(new Date().getHours() < 11 ? [['Morning,\n{me}', 'Good\nmorning']] : []), ['10 min,\n{me}?', '10 min?']]), { box: phone ? { x: .05, y: .055, w: .9, h: .19, at: 'bottom', align: 'center' } : { x: .05, y: .12, w: .9, h: .42, at: 'bottom', align: 'center' }, W, H, flat: true, drift: 'in' });
      const big = pic.big, glow = ctx.el('<div class="glow"></div>');
      big.style.color = '#7A3208';
      page.pic.append(glow);
      const size = parseFloat(big.style.fontSize), low = big.offsetHeight * 1.02 + 20;
      let y = low, now = 0;
      const set = (v) => { y = v; big.style.transform = `translateY(${v.toFixed(1)}px)`; glow.style.opacity = Math.max(0, Math.min(1, 1 - v / low)); };
      function rise(to, ms) { const from = y, t0 = performance.now(), id = ++now; return new Promise((done) => { if (ctx.reduced) { set(to); done(); return; } ctx.raf((t) => { if (id !== now) { done(); return false; } const p = Math.min(1, Math.max(0, (t - t0) / ms)); set(from + (to - from) * (1 - Math.pow(1 - p, 3))); if (p >= 1) { done(); return false; } return true; }); }); }
      set(low);
      pic.ready.then(() => rise(size * .1, 2300));
      let from = 0;
      page.drag((dx, dy, x, yy, what) => { if (what === 'down') { now++; from = y; } else if (what === 'move') set(Math.max(-H * .06, Math.min(low, from + dy))); else rise(size * .1, 900); });
    }
  });
})();
