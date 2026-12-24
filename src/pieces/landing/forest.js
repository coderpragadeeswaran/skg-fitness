import { App } from '../../stage/app';
import '../finish/_kit';
import './_kit';
/* Landing "Between the trees": huge light words stand between the trees, the dark trunks pass in front of them. Walk in with the finger. */
(() => {
  const K = App.landKit, P = '.v-landing-forest';
  App.add('landing', 'forest', {
    css: K.css(P, `
${P} .wood{position:absolute;inset:0;transform-origin:50% 45%;will-change:transform}
${P} .wood .shade{position:absolute;inset:0 0 38%;background:linear-gradient(rgba(16,26,18,.62),rgba(16,26,18,.55) 70%,rgba(16,26,18,0))}
${P} .mist{position:absolute;left:-60%;right:-60%;pointer-events:none;background:radial-gradient(32% 50% at 28% 50%,rgba(255,240,225,.62),rgba(255,240,225,0)),radial-gradient(38% 42% at 72% 55%,rgba(255,236,218,.5),rgba(255,236,218,0))}`),
    mount(ctx) {
      const { W, H } = ctx, phone = ctx.device === 'phone', page = K.page(ctx, { hint: 'Walk in', line: K.sub(), go: () => { aim = 1; return new Promise((r) => ctx.after(520, r)); } });
      const wood = ctx.el('<div class="wood"><div class="pic"></div></div>'), big = ctx.el('<p class="d big"></p>'), mist = [ctx.el('<div class="mist"></div>'), ctx.el('<div class="mist"></div>')];
      page.pic.append(wood, ...mist);
      const live = ctx.live(wood.firstChild, { photo: 'liked51', pos: phone ? [.6, .5] : [.6, .55], zoom: 1, drift: 'none', depth: 0, hand: false });
      const layer = App.finishKit.paper({ ctx, s: { photo: 'liked51' } }, live, .8); layer.wrap.before(ctx.el('<i class="shade"></i>')); layer.wrap.append(big);
      const box = phone ? { y: .1, h: .4 } : { y: .15, h: .46 }, b = App.kit.big(ctx, big, K.line([['{me},\nyou in?', 'You\nin?'], ['Out here,\n{me}', 'Out\nhere'], ['Come on,\n{me}', 'Come\non']]), W * (phone ? .8 : .7), H * box.h);
      Object.assign(big.style, { left: layer.x((W - b.width) / 2) + 'px', top: layer.y(H * box.y + (H * box.h - b.height) / 2) + 'px', textAlign: 'center', color: '#FFF9EA' });
      Object.assign(mist[0].style, { top: H * .1 + 'px', height: H * .34 + 'px' }); Object.assign(mist[1].style, { top: H * .3 + 'px', height: H * .3 + 'px' });
      let aim = 0, at = ctx.reduced ? 0 : -.35, hold = 0;
      const draw = (t) => {
        wood.style.transform = `scale(${(1.03 + (at + .35) * .42).toFixed(4)})`;
        big.style.transform = `scale(${(1 + at * .16).toFixed(4)})`;
        big.style.opacity = Math.min(1, 1 + at * 1.6).toFixed(3);
        mist.forEach((m, i) => { m.style.transform = `translateX(${(Math.sin(t / (i ? 9000 : 13000) + i * 2) * W * .34).toFixed(1)}px)`; m.style.opacity = (i ? .3 : .45) - Math.max(0, at) * .3; });
      };
      draw(0);
      if (!ctx.reduced) ctx.raf((t, dt) => { at += (aim - at) * Math.min(1, dt / 620); draw(t); });
      page.drag((dx, dy, x, y, what) => { if (what === 'down') hold = aim; else if (what === 'move') aim = Math.max(-.3, Math.min(1, hold - dy / H * 2.2)); else aim = 0; });
      return () => live.stop && live.stop();
    }
  });
})();
