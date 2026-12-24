import { App } from '../../stage/app';
import './_kit';
/* Landing "Behind the mountain": the words come up behind the ridge like the sun. Pull them up or let them sink. */
(() => {
  const K = App.landKit, P = '.v-landing-ridge';
  /* The cut of these photos is all the land below the sky, so the words can come up behind it. box = where they stand, ink = their colour. */
  const box = (x, y, w, h) => ({ x, y, w, h });
  const PLACES = {
    ridge1: { ink: '#7A3208', phone: { pos: [.46, .5], zoom: 1, box: box(.05, .055, .9, .19) }, laptop: { pos: [.5, .25], zoom: 1, box: box(.05, .12, .9, .42) } },
    liked85: { ink: '#0f3b30', phone: { pos: [.42, .5], zoom: 1, box: box(.05, .1, .9, .24) }, laptop: { pos: [.5, .5], zoom: 1, box: box(.05, .06, .9, .28) } },
    liked94: { night: true, ink: '#f3f6ff', phone: { pos: [.45, .5], zoom: 1, box: box(.05, .1, .9, .36) }, laptop: { pos: [.5, .5], zoom: 1, box: box(.05, .08, .9, .44) } },
  };
  App.add('landing', 'ridge', {
    css: K.css(P, `
${P} .glow{position:absolute;inset:0;background:radial-gradient(90% 46% at 44% 27%,rgba(255,196,110,.75),rgba(255,190,120,.25) 55%,rgba(255,190,120,0));mix-blend-mode:soft-light;pointer-events:none}`),
    mount(ctx) {
      const { W, H } = ctx, phone = ctx.device === 'phone', page = K.page(ctx, { hint: 'Pull it up', top: 'dark', line: K.sub(), go: () => rise(-H * .5, 520).then(() => 0) });
      const s = App.kit.scene(ctx, 'landing', (x) => PLACES[x.photo]), v = PLACES[s.photo], view = v[ctx.device];
      if (v.night) page.top.style.color = page.t.lit;
      const pic = App.kit.picture(ctx, page.pic, s, K.line([['Up for it,\n{me}?', 'Up\nfor it?'], ...(new Date().getHours() < 11 ? [['Morning,\n{me}', 'Good\nmorning']] : []), ['10 min,\n{me}?', '10 min?']]), { box: { ...view.box, at: 'bottom', align: 'center' }, pos: view.pos, zoom: view.zoom, tone: 'dark', W, H, flat: true, drift: 'in' });
      const big = pic.big, glow = ctx.el('<div class="glow"></div>');
      big.style.color = v.ink;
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
