import { App } from '../../stage/app';
import './_kit';
/* Finish "Behind you": the line of the day stands huge behind the person and comes up from behind the shoulders. Pull it: it walks past behind you. */
(() => {
  const FK = App.finishKit, S = FK.scene, big = (x, y, w, h, more) => ({ text: { x, y, w, h }, ...more });
  const POS = { liked82: { pos: [.27, .5] } }; // on a phone only one of the two fits
  const NOT = ['wide05', 'road02', 'wide06', 'det04', 'ride03']; // their cut is the land, or a hand
  App.add('finish', 'behind', {
    css: FK.css('behind'),
    mount(ctx) {
      const page = FK.page(ctx, {
        id: 'behind', kind: 'walk', line: 'Out and\nback',
        // every photo of the finish card that has somebody in it, the words stand behind them
        scenes: { home: App.kit.scenes('finish').filter((s) => App.photos[s.photo].cut && !NOT.includes(s.photo)).map((s) => S(s.id, { phone: { ...big(.05, .075, .9, .3), ...POS[s.photo] } })) },
        make(e) {
          const pic = FK.picture(e, { max: 4 }), H = e.H;
          return { live: pic.live, ready: pic.ready, pic, low: e.s.own && e.s.low ? H * .8 : 0,
            write(t) { const b = pic.big; ctx.anim(b, [{ transform: 'none' }, { transform: `translateY(${H * .4}px)`, opacity: 0 }], { duration: 380, easing: 'drop' }).finished.then(() => { pic.word(t); this.enter(); }, () => {}); },
            enter() { ctx.anim(pic.big, [{ transform: `translateY(${e.s.own ? 34 : H * .42}px)`, opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }], { duration: 1250, easing: 'out' }); } };
        }
      });
      // the words go past behind the person, far away as slowly as a house
      FK.hand(ctx, page.pic, { tap: page.next, each(x) { const p = page.now; if (p) p.pic.big.style.transform = Math.abs(x) < .3 ? '' : `translateX(${x.toFixed(1)}px)`; } });
    }
  });
})();
