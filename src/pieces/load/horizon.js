import { App } from '../../stage/app';
import './_kit';
/* Loading "Sun up: the sky opens and the app is behind it." */
(() => {
  const L = App.loadKit, P = '.v-load-horizon';
  /* line = where the land meets the sky in the photo, x = the middle of the screen */
  const PLACES = [{ photo: 'dune1', line: .845, x: .53 }, { photo: 'liked05', line: .47, x: .56 }];
  let turn = Math.floor(Math.random() * 2);
  App.add('load', 'horizon', {
    css: `${P} .half{position:absolute;inset:0;will-change:transform}${P} .sun{position:absolute;left:0;right:0;height:60%;background:radial-gradient(50% 50% at 50% 100%,rgba(255,214,150,.95),rgba(255,190,120,.35) 45%,rgba(255,190,120,0))}${P} .d{color:#fff}`,
    mount(ctx) {
      const { W, H, root } = ctx;
      const s = PLACES[turn++ % PLACES.length], at = Math.round((s.line > .6 ? .8 : .55) * H), pic = L.level(ctx, s, at);
      const half = (clip) => { const d = ctx.el(`<div class="half" style="clip-path:${clip}"></div>`); d.append(pic.cloneNode()); root.append(d); return d; };
      const sky = half(`inset(0 0 ${H - at}px 0)`), land = half(`inset(${at - 1}px 0 0 0)`), sun = ctx.el(`<div class="sun" style="top:${at - H * .6}px"></div>`), n = L.word(ctx, App.name, W * .6, H * .3);
      sky.append(sun, n); const h = n.offsetHeight; n.style.left = (W - n.offsetWidth) / 2 + 'px'; n.style.top = at - h * .86 + 'px';
      L.run(ctx, [1300, (p) => { const e = L.out(p); n.style.transform = `translateY(${(1 - e) * h}px)`; sun.style.opacity = e; }], [260, () => {}], [620, (p) => { const e = L.io(p); sky.style.transform = `translateY(${-e * at}px)`; land.style.transform = `translateY(${e * (H - at)}px)`; }]);
    }
  });
})();
