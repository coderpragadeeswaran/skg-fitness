import { App } from '../../stage/app';
import './_kit';
/* Finish "On the ground": your minutes are painted on the ground like a road sign, the roller comes from your feet. Pull: the paint runs along the road. */
(() => {
  const FK = App.finishKit, P = '.v-finish-floor', S = FK.scene;
  /* q = straight piece of the ground in the photo that carries the paint (tl tr br bl), keep = paint that stays where the ground is dark */
  const G = {
    det04: { keep: .42, phone: { pos: [.46, .5], zoom: 1, q: [[.305, .072], [.60, .072], [.725, .545], [.175, .545]] }, laptop: { pos: [.45, .32], zoom: 1, q: [[.215, .12], [.665, .12], [.78, .44], [.10, .44]] } },
    tall01: { keep: .72, phone: { pos: [.53, .5], zoom: 1, q: [[.345, .37], [.715, .37], [.765, .575], [.295, .575]] }, laptop: { pos: [.53, .42], zoom: 1, q: [[.31, .355], [.75, .355], [.82, .545], [.235, .545]] } },
    walk05: { keep: .72, phone: { pos: [.515, .5], zoom: 1, q: [[.455, .42], [.625, .455], [.618, .72], [.402, .69]] }, laptop: { pos: [.5, .55], zoom: 1, q: [[.45, .40], [.66, .44], [.63, .80], [.28, .74]] } },
    wide06: { keep: .6, phone: { pos: [.47, .6], zoom: 1.12, q: [[.405, .50], [.525, .50], [.545, .712], [.305, .712]] }, laptop: { pos: [.45, .72], zoom: 1.04, q: [[.345, .545], [.515, .545], [.475, .8], [.12, .8]] } },
    ride03: { keep: .5, dark: true, phone: { pos: [.47, .42], zoom: 1, q: [[.19, .06], [.76, .06], [.80, .44], [.15, .44]] }, laptop: { pos: [.5, .36], zoom: 1, q: [[.20, .17], [.77, .17], [.80, .40], [.17, .40]] } },
    ride04: { keep: .6, phone: { pos: [.47, .5], zoom: 1, q: [[.20, .42], [.72, .42], [.74, .68], [.18, .68]] }, laptop: { pos: [.5, .5], zoom: 1, q: [[.08, .42], [.72, .42], [.74, .66], [.06, .66]] } },
    home04: { keep: .5, phone: { pos: [.5, .42], zoom: 1, q: [[.19, .10], [.81, .10], [.85, .52], [.15, .52]] }, laptop: { pos: [.5, .42], zoom: 1, q: [[.12, .26], [.88, .26], [.92, .54], [.08, .54]] } }
  };
  const spot = (photo, fx) => S('g-' + photo, { photo, fx: fx || 'none', ground: G[photo], phone: { ...G[photo].phone, tone: 'light' }, laptop: { ...G[photo].laptop, tone: 'light' } });
  App.add('finish', 'floor', {
    css: FK.css('floor') + `
${P} .road{position:absolute;inset:0}
${P} .paint{position:absolute;left:0;top:0;margin:0;transform-origin:0 0;white-space:nowrap;text-align:center}`,
    mount(ctx) {
      const page = FK.page(ctx, {
        id: 'floor', kind: 'walk', line: 'Took\nthe long way', big: (d) => `${d.min}\nmin`,
        scenes: { walk: [spot('det04', 'sun'), spot('tall01', 'water'), spot('walk05'), spot('wide06', 'glow')], ride: [spot('ride04'), spot('ride03')], home: [spot('home04', 'sun')] },
        make(e) {
          const dev = e.phone ? 'phone' : 'laptop', g = e.s.ground, cam = e.s[dev], live = e.ctx.live(e.host, { photo: e.s.photo, pos: cam.pos, zoom: cam.zoom, fx: e.s.fx, hand: false });
          const T = App.kit.tones(ctx), L = FK.paper(e, live, g ? g.keep : .6), color = (g ? g.dark : cam.tone === 'dark') ? T.dim : T.lit;
          const q = g ? cam.q.map(L.at) : ((t) => [[t.x + t.w * .13, t.y], [t.x + t.w * .87, t.y], [t.x + t.w, t.y + t.h], [t.x, t.y + t.h]])(cam.text).map((p) => [L.x(p[0] * e.W), L.y(p[1] * e.H)]);
          const M = FK.onto(1, 1, q), wide = Math.max(220, Math.hypot(q[2][0] - q[3][0], q[2][1] - q[3][1]));
          const paint = ctx.el('<div class="road"></div>'); L.wrap.append(paint);
          const rows = [];
          /** Each row lies on its own piece of the road, as wide as the road and long like a real sign. */
          const put = (d) => { for (const n of rows) n.style.transform = FK.onto(n.w, n.h, [M.at(0, n.a + d), M.at(1, n.a + d), M.at(1, n.z + d), M.at(0, n.z + d)]).css; };
          const write = (t) => {
            for (const n of rows.splice(0)) n.remove();
            t.split('\n').forEach((x, i, all) => {
              const n = ctx.el('<p class="d paint" aria-hidden="true"></p>'), c = App.kit.big(ctx, n, x, wide, 900, 1); n.style.color = color; paint.append(n);
              const len = all.length < 2 ? [0, 1] : i ? [.655, 1.0] : [0, .625];   // the number is the big thing
              Object.assign(n, { w: c.width, h: c.size * .74, a: len[0], z: len[1] }); n.style.lineHeight = n.h + 'px'; n.style.height = n.h + 'px'; rows.push(n);
            });
            put(0);
          };
          write(e.text);
          return { live, ready: live.ready, put, low: Math.max(q[2][1], q[3][1]) / L.u + live.box.y + 56,
            enter() { FK.run(ctx, 1250, (p) => { paint.style.clipPath = FK.brush(FK.io(p), 'up', e.W); }); ctx.anim(paint, [{ opacity: 1 }, { opacity: 1, offset: .45 }, { opacity: .93 }], { duration: 2600 }); } };
        }
      });
      FK.hand(ctx, page.pic, { tap() { page.next(); }, each(x, y) { const p = page.now; if (p) p.put(FK.cap(y / page.H, -.5, .4) * .9); } });
    }
  });
})();
