import { App } from '../../stage/app';
import './_kit';
/* Landing "Never the same": another strong photo on every visit, the words stand behind the person. Tap the picture for the next one. */
(() => {
  const K = App.landKit, P = '.v-landing-reel';
  App.add('landing', 'reel', {
    css: K.css(P, `${P} .shot{position:absolute;inset:0;overflow:hidden}`),
    mount(ctx) {
      const page = K.page(ctx, { hint: 'Tap for the next one', line: K.sub() });
      let now = null, busy = false;
      const words = () => K.line([['{me},\nyou in?', 'You\nin?'], ['Your turn,\n{me}?', 'Your\nturn?'], ['10 min,\n{me}?', '10\nmin?'], ['Let’s go,\n{me}', 'Let’s\ngo']]);
      /** The place for the words from the list, moved up when it would touch the sentence or the button. */
      const room = (s) => {
        const { W, H } = ctx, b = App.sceneLook(s, ctx.device, W, H).big, end = page.end(), y = Math.max(H * .09, Math.min(b.y, end - b.h));
        return { x: b.x / W, y: y / H, w: b.w / W, h: Math.min(b.h, end - y) / H, at: b.at, align: b.align };
      };
      /** The next photo grows softly out of the old one. */
      function next() {
        if (busy) return;
        busy = true;
        const shot = ctx.el('<div class="shot"></div>'), old = now, s = App.kit.scene(ctx, 'landing');
        page.pic.append(shot);
        if (old) shot.style.opacity = 0;
        const pic = App.kit.picture(ctx, shot, s, words(), { W: ctx.W, H: ctx.H, box: room(s) });
        now = shot;
        pic.ready.then(() => {
          page.seenOn(pic.live);
          shot.style.opacity = '';
          ctx.anim(pic.big, [{ transform: `translateY(${ctx.H * 0.2}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1100, easing: 'out' });
          if (!old) { busy = false; return; }
          ctx.anim(shot, [{ opacity: 0 }, { opacity: 1 }], { duration: 700 }).finished.then(() => { old.remove(); busy = false; }, () => {});
        });
      }
      next();
      ctx.on(page.me, 'click', (e) => { if (!e.target.closest('button')) { page.me.classList.add('used'); next(); } });
    },
  });
})();
