import { App } from '../../stage/app';
import './_kit';
/* Behind you both. The seconds stand on the horizon, as big as a house, and you two move in front of them.
   The number goes down behind the ground like the sun. After 40 seconds it is gone. */
App.add('move', 'numeral', App.moveKit.version({
  id: 'numeral', places: ['ridge', 'sunset', 'road', 'rocks', 'sea', 'desert', 'park', 'terrace', 'beach', 'bridge', 'sun', 'crossing', 'harbour'],
  css: '& .sky{overflow:hidden}& .num-big{will-change:transform;transform-origin:50% 85.5%}',
  build(P, e, ctx) {
    const [a, b] = P.s.sky.map(P.y), W = P.W, top = P.phone ? 148 : 40, low = Math.max(a, b);
    const sky = P.put('<div class="sky"></div>', 0, 0, W, low);
    sky.style.clipPath = `polygon(0 0,100% 0,100% ${b / low * 100}%,0 ${a / low * 100}%)`;
    const u = P.u, w = P.phone ? W * .94 : W * .5, h = Math.min(low - top, P.H * .46);
    const n = P.number((P.phone ? W * .03 : W * .28) * u, (low - h + 6) * u, w, h, { into: sky });
    // wide letters are pulled up, so the number is always taller than you
    const tall = () => Math.min(2.1, Math.max(1, h * u / (.71 * n._size)));
    P.actor('friend'); P.actor('me');
    P.each = () => { const since = e.restAll - e.left, go = e.resting && e.block && since < 1.1 ? since / 1.1 : 0; /* the old number sets behind the hill */ n.style.transform = `translateY(${((e.p * .3 + go * .8) * h * u).toFixed(1)}px) scaleY(${tall().toFixed(3)})`; };
  }
}));
