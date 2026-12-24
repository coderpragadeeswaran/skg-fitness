import { App } from '../../stage/app';
import './_kit';
/* Finish "Behind you": the line of the day stands huge behind the person and comes up from behind the shoulders. Pull it: it walks past behind you. */
(() => {
  const FK = App.finishKit, S = FK.scene, big = (x, y, w, h, more) => ({ text: { x, y, w, h }, ...more });
  App.add('finish', 'behind', {
    css: FK.css('behind'),
    mount(ctx) {
      const page = FK.page(ctx, {
        id: 'behind', kind: 'walk', line: 'Out and\nback',
        scenes: {
          walk: [
            S('evening-street', { phone: big(.06, .075, .88, .37), laptop: big(.03, .12, .8, .66) }),
            S('roof-close', { phone: { pos: [.53, .4], zoom: 1.5, ...big(.06, .075, .88, .36) }, laptop: big(.04, .1, .8, .6) }),
            S('corridor-close', { phone: { zoom: 1.75, ...big(.06, .075, .88, .36) }, laptop: big(.36, .12, .6, .6) }),
            S('stone-arch', { phone: big(.2, .07, .62, .3), laptop: big(.4, .12, .56, .56) }),
            S('low-sun', { phone: { zoom: 1.4, pos: [.52, .45], ...big(.06, .075, .88, .34) }, laptop: big(.1, .1, .8, .6) })
          ],
          ride: [S('night-ride', { phone: big(.06, .075, .88, .36) }), S('bricks', { phone: big(.3, .075, .66, .34) }), 'handlebar', 'city-lights'],
          home: [S('dancer', { phone: big(.06, .075, .88, .4) }), S('red-wall', { phone: big(.06, .075, .88, .3) }), S('morning', { phone: big(.06, .075, .88, .34) }), 'on-the-mat', 'carpet']
        },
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
