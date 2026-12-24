import { App } from '../../stage/app';
import './_kit';
/* Two shadows. The seconds are painted on a real wall in the evening sun, and the two of you are only shadows on it.
   The sun goes down: slowly the shadows lean over and get longer. */
App.add('move', 'shadow', App.moveKit.version({
  id: 'shadow', places: ['tiles', 'stripes'],
  css: '& .ledge{z-index:4;filter:blur(1.2px)}& .num-big{z-index:1}',
  build(P, e, ctx) {
    const { W, H, phone } = P, base = (phone ? .8 : .8) * H, step = H * .095;
    P.number(W * (phone ? .05 : .32), phone ? H * .15 : H * .06, W * (phone ? .9 : .56), phone ? H * .42 : H * .62, { then: P.paint });
    const b = P.actor('friend', { style: 'wall', y: base - step, x: phone ? .72 : .74 }), a = P.actor('me', { style: 'wall', y: base, x: phone ? .3 : .42 });
    // what the sun does not reach: two steps in the dark, everybody on his own
    const l = P.put('<i class="ledge"></i>', -30, base - step, W + 60, H - base + step + 40), cut = (phone ? .5 : .6) * 100, up = step / (H - base + step + 40) * 100;
    l.style.background = P.s.ledge; l.style.opacity = .93;
    l.style.clipPath = `polygon(0 ${up}%,${cut}% ${up}%,${cut + .8}% 0,100% 0,100% 100%,0 100%)`;
    P.each = () => { const p = e.p; P.lean = -.13 + p * .3; P.grow = .94 + p * .22; };
  }
}));
