import { App } from '../../stage/app';
import './_kit';
/* Finish "On the horizon": the number of your minutes comes up behind the hill like a moon and stays. You are small in it. Pull it down, let it rise. */
(() => {
  const FK = App.finishKit, S = FK.scene, foot = (x, y, w, h, more) => ({ text: { x, y, w, h, at: 'bottom', align: 'center' }, ...more });
  App.add('finish', 'horizon', {
    css: FK.css('horizon'),
    mount(ctx) {
      const page = FK.page(ctx, {
        id: 'horizon', kind: 'walk', line: 'Done by {to}', big: (d) => String(d.min),
        scenes: {
          home: [
            S('ridge', { line: .7875, phone: { pos: [.292, .5], zoom: 1, ...foot(.03, .12, .94, .66) }, laptop: { pos: [.4, .5], ...foot(.05, .1, .62, .69) } }),
            S('horizon', { phone: { pos: [.36, .6], zoom: 1.2, ...foot(.04, .1, .92, .495) }, laptop: foot(.2, .12, .6, .48) }),
            S('low-sun', { at: .56, phone: { pos: [.52, .42], zoom: 1.15, ...foot(.04, .07, .92, .36) }, laptop: { pos: [.52, .4], ...foot(.14, .06, .72, .5) } }),
            S('liked77', { line: .478, at: .52, phone: { pos: [.36, .5], ...foot(.04, .1, .92, .4) }, laptop: { pos: [.5, .5], ...foot(.1, .08, .8, .4) } }),
            S('liked84', { line: .432, at: .5, phone: { pos: [.55, .5], ...foot(.04, .1, .92, .4) }, laptop: { pos: [.5, .5], ...foot(.1, .08, .8, .4) } }),
          ],
        },
        make(e) {
          // the horizon stands above the small text on every phone, and the number stands on the horizon
          const f = App.photos[e.s.photo], cam = e.s[e.phone ? 'phone' : 'laptop'], line = e.s.line || f.horizon, y = Math.min(e.H * (e.phone ? e.s.at || .72 : .7), e.foot), o = {};
          if (line && !e.s.own) { Object.assign(o, FK.level(e.s.photo, e.W, e.H, line, y, cam.pos[0], cam.zoom)); const t = cam.text, top = e.phone ? 56 : 40; o.box = { x: t.x, w: t.w, y: top / e.H, h: (y - top) / e.H, at: 'bottom', align: 'center' }; }
          const pic = FK.picture(e, o), low = () => e.H * .62;
          return { live: pic.live, ready: pic.ready, pic, low: y + 62,
            enter() { ctx.anim(pic.big, [{ transform: `translateY(${low()}px)` }, { transform: 'none' }], { duration: 1500, easing: 'out' }); } };
        }
      });
      const set = (y) => { const p = page.now; if (p) p.pic.big.style.transform = Math.abs(y) < .3 ? '' : `translateY(${y.toFixed(1)}px)`; };
      FK.hand(ctx, page.pic, { tap() { page.next(); }, each(x, y) { set(y > 0 ? y * 1.15 : y * .12); } });
    }
  });
})();
