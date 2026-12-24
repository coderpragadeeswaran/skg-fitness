import { App } from '../../stage/app';
import './_kit';
/* Two rooms. His room above, your room below, one cut between them. The seconds hang in both rooms at once.
   The cut turns like the hand of a clock, once from one side to the other in 40 seconds. */
App.add('move', 'tworooms', App.moveKit.version({
  id: 'tworooms', own: true, places: ['room', 'road', 'sunset', 'crossing'],
  css: '& .half{position:absolute;inset:0;overflow:hidden}& .half .live{position:absolute}& .num-big{position:absolute;z-index:2}& .low{z-index:3}',
  build(none, e, ctx, hud, host, k) {
    const K = App.moveKit, W = ctx.W, H = ctx.H, phone = ctx.device === 'phone', S = K.places;
    const PAIRS = [['room', 'terrace'], ['road', 'bridge'], ['sunset', 'beach'], ['crossing', 'park']];
    const CAM = { room: [.79, .52, 1.25, .36], terrace: [.45, .62, 1], road: [.5, .55, 1], bridge: [.48, .62, 1], sunset: [.4, .6, 1.05], beach: [.42, .6, 1.05], crossing: [.45, .55, 1], park: [.42, .6, 1.05] };
    const make = (i) => {                                          // i 0 = his, above (left on a laptop). 1 = yours
      const id = PAIRS[k % PAIRS.length][i], half = ctx.el('<div class="half"><div></div></div>'), pic = half.firstElementChild, w = phone ? W : W * .6, h = phone ? H * .6 : H;
      Object.assign(pic.style, { left: (phone || !i ? 0 : W - w) + 'px', top: (phone && i ? H - h : 0) + 'px', width: w + 'px', height: h + 'px' });
      host.append(half);
      const P = K.place(ctx, pic, id, e, hud, { w, h, cam: CAM[id] });
      P.half = half;
      return P;
    };
    const A = make(0), B = make(1), both = { host, s: { top: S[A.id].top, low: S[B.id].low }, others: [A, B], turn: 0, draw() { A.draw(); B.draw(); }, stop() { both.dead = true; off(); A.stop(); B.stop(); host.remove(); } };
    ctx.figReady().then(() => {
      if (!ctx.alive || both.dead) return;
      A.ready = B.ready = true;
      const nw = phone ? W * .62 : W * .3, nh = phone ? H * .29 : H * .4;
      for (const P of [A, B]) {                                   // the same number, once in each room, each in the light of its room
        const n = P.number(0, 0, nw, nh, { into: P.half, then(el) { el.style.width = nw + 'px'; el.style.top = H / 2 - el._size * .5 + 'px'; }, color: P === A && P.s.body ? App.mix(P.num, P.s.body[2], .45) : P.num });
        Object.assign(n.style, { left: (phone ? 20 : (W - nw) / 2) + 'px', textAlign: phone ? 'left' : 'center', width: nw + 'px' });
      }
      A.actor('friend', { x: phone ? .74 : .51, y: A.H * (phone ? .585 : .71), m: phone ? H * .16 : H * .3, face: phone ? -1 : 1, alone: 1, style: S[A.id].wall ? 'wall' : 'body' });
      B.actor('me', { x: phone ? .74 : .52, y: phone ? Math.min(B.H * .78, B.H - 124) : B.H * .74, m: phone ? H * .165 : H * .3, face: -1, style: S[B.id].wall ? 'wall' : 'body' });
      both.draw();
    }, () => {});
    const off = e.on('frame', () => {
      if (both.dead) return;
      const q = (e.p - .5) * (phone ? .5 : .4), m = H / 2, d = q * W / 2, x = W / 2, dx = q * H / 2;
      A.half.style.clipPath = phone ? `polygon(0 0,100% 0,100% ${m - d - 2}px,0 ${m + d - 2}px)` : `polygon(0 0,${x + dx - 2}px 0,${x - dx - 2}px 100%,0 100%)`;
      B.half.style.clipPath = phone ? `polygon(0 ${m + d + 2}px,100% ${m - d + 2}px,100% 100%,0 100%)` : `polygon(${x + dx + 2}px 0,100% 0,100% 100%,${x - dx + 2}px 100%)`;
    });
    return both;
  }
}));
