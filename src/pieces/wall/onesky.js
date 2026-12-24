import { App } from '../../stage/app';
import './_kit';
/* Wall "One long sky": from before sunrise to night, one horizon through all pictures. Their words have half gone down behind it. Pull them up, they stay. */
App.add('wall', 'onesky', {
  css: App.wallKit.css('onesky', `& .lv-t .d{will-change:transform}`),
  mount(ctx) {
    const K = App.wallKit, W = ctx.W, lap = ctx.device === 'laptop';
    // photo point on the horizon, how much of the photo is seen, where the words may stand (x, width)
    const SKY = { ridge: [[.336, .786], .42, .36, .52, .66], 'open-road': [[.34, .655], .46, .32, .4, .95], 'low-sun': [[.5, .43], .52, .8, .5, 1], roof: [[.53, .345], .55, .74, .6, .9], 'evening-street': [[.6, .47], .56, .3, .62, .6] };
    let grab = 0;
    return K.deck(ctx, 'onesky', {
      order: [['p5', 'ridge'], ['p6', 'open-road'], ['p3', 'low-sun'], ['p4', 'roof', 1], ['p2', 'evening-street']], end: 'forest-road', hint: 'Pull it up', side: 'r', ms: 900, skip: Object.keys(SKY),
      hh: (D) => D.top + (D.H - D.top) * .82,
      build(g) {
        const [at, sx, part, lx, lpart] = SKY[g.it.scene], y = Math.round(lap ? g.D.H * .72 : Math.min(g.floor - 14, g.D.top + (g.D.H - g.D.top) * .56));
        const aim = ctx.kit.aim(g.s.photo, W, g.hh, { p: at, s: [lap ? lx : sx, y / g.hh], part: lap ? lpart : part });
        const pic = g.picture(undefined, { ...aim, box: lap ? [W * .05, g.top + 10, W * .56, y - g.top - 10] : [W * .05, g.top + 4, W * .85, y - g.top - 4], at: 'bottom' });
        const hy = g.live.px([.5, at[1]])[1], big = pic.big, down = Math.round(g.th * .5);
        pic.words.style.clipPath = `inset(-60px -60px calc(100% - ${hy}px) -60px)`;                  // the ground is in front of the words
        big.style.top = parseFloat(big.style.top) + hy - y + 'px';
        g.down = down; g.now = down; g.shift = (v) => { g.now = v; big.style.transform = `translateY(${v.toFixed(1)}px)`; };
        g.slide = (to, ms) => { const from = g.now, t0 = performance.now(), n = g.n = (g.n || 0) + 1; if (ctx.reduced || !ms) { g.shift(to); return; }
          ctx.raf(() => { if (g.n !== n) return false; const t = K.clamp((performance.now() - t0) / ms), e = 1 - Math.pow(1 - t, 3); g.shift(K.mix(from, to, e + (to === 0 ? Math.sin(t * Math.PI) * .05 : 0))); return t < 1; }); };
        g.set = (on, soft) => { if (on) g.slide(0, soft ? 760 : 0); else g.shift(down); };
      },
      // the words breathe once, so the hand knows where to pull
      rest(D, g) { if (!g.down || ctx.reduced) return; const free = () => g === D.now() && !grab && !K.state.up[g.it.id]; ctx.after(1400, () => { if (free() && g.now === g.down) { g.slide(g.down * .8, 520); ctx.after(580, () => { if (free()) g.slide(g.down, 520); }); } }); },
      takes: (g, m) => !K.state.up[g.it.id] && g.shift && Math.abs(m.dy) > Math.abs(m.dx),
      drag(g, m) { grab = 1; g.n = (g.n || 0) + 1; const v = g.down + m.dy - m.my; g.shift(v < 0 ? v * .25 : Math.min(v, g.down * 1.15)); },
      drop(g, m) { grab = 0; if (g.now < g.down * .7 || m.vy < -.4) K.now.lift(g); else g.slide(g.down, 420); },
      flow(p, a, b, d) {                                    // sky runs into sky
        const soft = 110 * 4 * p * (1 - p), m = `linear-gradient(${d > 0 ? 'to right' : 'to left'},transparent,#000 ${soft + 1}px)`;
        a.put(a.el, { transform: `translateX(${-d * p * W}px)`, zIndex: 0 });
        b.put(b.el, { transform: `translateX(${d * ((1 - p) * W - soft)}px)`, zIndex: 2, maskImage: m, webkitMaskImage: m });
      }
    });
  }
});
