import { App } from '../../stage/app';
import './_kit';
/* Wall "Stand next to them": their words are painted on the ground. Touch it, and your own shadow falls next to theirs and stays. */
App.add('wall', 'trail', {
  css: App.wallKit.css('trail', `
& .ground{position:absolute;margin:0;white-space:nowrap}
& .shade2{position:absolute;pointer-events:none;mix-blend-mode:multiply;transform-origin:50% 100%;opacity:0;z-index:1}
& .shade2 img{width:100%;height:100%;filter:brightness(0) blur(1.6px)}
& .up .shade2{opacity:var(--o)}`),
  mount(ctx) {
    const K = App.wallKit, W = ctx.W, lap = ctx.device === 'laptop';
    /* words: box in the free room (x, y, w, h) and how the ground lies: tilt back, turn, slant.  me: where my feet are (x of W, y of the room), height of my shadow (of the room), lean in degrees, width, strength */
    const ON = {
      'track-shadow': { box: [.06, .06, .88, .84], tilt: 34, me: [.86, 1.46, 1.3, -3, 1, .6], c: 1 }, pavement: { box: [.06, .02, .9, .46], tilt: 40, turn: -5, me: [1.04, .5, .86, -121, .9, .8] },
      'from-above': { box: [.06, .56, .88, .42], tilt: 0, turn: -8, me: [.56, 1.0, .52, 62, .9, .66] }, 'bare-feet': { box: [.07, .02, .86, .5], tilt: 42, me: [.74, 1.4, 1.2, 3, 1, .8] },
      'bowl-close': { box: [.05, .46, .74, .36], tilt: 26, turn: -5, slant: -10, me: [.44, .46, .32, 0, 1, .86] }
    };
    return K.deck(ctx, 'trail', {
      order: [['p3', 'track-shadow'], ['p6', 'from-above'], ['p4', 'pavement', 1], ['p1', 'bare-feet'], ['p5', 'bowl-close']], end: 'open-road', hint: 'Stand next to them', axis: 'y', ms: 900,
      build(g) {
        const u = ON[g.it.scene], T = g.top, R = lap ? g.hh * .8 : g.R;
        const mine = ctx.el(`<div class="shade2" aria-hidden="true"><img alt="" src="${ctx.img('tall01', 'cut')}"></div>`);
        const pic = g.picture(undefined, { extra: mine, ...(lap ? {} : { box: [u.box[0] * W, T + u.box[1] * R, u.box[2] * W, u.box[3] * R] }), align: u.c ? 'center' : 'left' }), big = pic.big;
        big.style.transformOrigin = '50% 100%'; big.style.transform = `perspective(620px) rotateX(${u.tilt}deg) rotate(${u.turn || 0}deg) skewX(${u.slant || 0}deg)`;
        const f = App.photos.tall01, [mx, my, mh, lean, mw, o] = u.me, h = mh * R, w = h * (f.cut.w * f.w) / (f.cut.h * f.h) * mw * .82;
        Object.assign(mine.style, { left: mx * W - w / 2 + 'px', top: T + my * R - h + 'px', width: w + 'px', height: h + 'px', transform: `rotate(${lean}deg)` }); mine.style.setProperty('--o', o);
        g.set = (on, soft) => { g.el.classList.toggle('up', on); if (on && soft) ctx.anim(mine, [{ transform: `rotate(${lean + 16}deg) scaleY(.04)`, opacity: 0 }, { opacity: o, offset: .3 }, { transform: `rotate(${lean}deg) scaleY(1)`, opacity: o }], { duration: 950, easing: 'out' }); };
      },
      flow(p, a, b, d) {                                    // you walk on: one ground runs into the next
        const H = (d > 0 ? a : b).hh; a.put(a.el, { transform: `translateY(${-d * p * H}px)`, zIndex: d > 0 ? 1 : 2 }); b.put(b.el, { transform: `translateY(${d * (1 - p) * H}px)`, zIndex: d > 0 ? 2 : 1 }); for (const g of [a, b]) g.put(g.foot, { opacity: 0 });
      }
    });
  }
});
