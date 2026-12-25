import { App } from '../../stage/app';
import './_kit';
/* Loading "Now": the clock runs to this minute and stops, and the name of the app takes its place. It is the clock of this phone, with 12 or 24 hours like everywhere on it. */
(() => {
  const L = App.loadKit, P = '.v-load-clock', BACK = 187; // minutes it runs
  const half = () => /^h1[12]$/.test(new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hourCycle || '');
  App.add('load', 'clock', {
    // the hours end and the minutes begin at the colon, so nothing moves when 9 becomes 10
    css: `${P} .bg{position:absolute;inset:0;background:var(--ground);overflow:hidden}${P} .t{position:absolute;left:0;top:50%;margin:0;white-space:nowrap;line-height:1;transform-origin:50% 50%}${P} .h{position:absolute;right:100%;top:0}${P} .m{position:absolute;left:100%;top:0}`,
    mount(ctx) {
      const { W, H, root } = ctx, d = new Date(), now = d.getHours() * 60 + d.getMinutes(), twelve = half();
      const hour = (m) => { const h = Math.floor(m / 60) % 24; return String(twelve ? h % 12 || 12 : h); }, day = (m) => ((Math.round(m) % 1440) + 1440) % 1440;
      const bg = ctx.el('<div class="bg"><p class="d t"><span class="h"></span>:<span class="m"></span></p></div>'), t = bg.firstChild, [h, m] = t.children;
      let was = -1;
      const set = (at) => { const n = day(at); if (n === was) return; was = n; h.innerHTML = ctx.digits(hour(n)); m.innerHTML = ctx.digits(String(n % 60).padStart(2, '0')); };
      root.append(bg); t.style.visibility = 'hidden';
      ctx.lettersReady().then(() => {
        if (!ctx.alive) return;
        // as big as fits, for the longest time on the way, and the time at the end stands in the middle
        t.style.fontSize = '200px'; set(now); const end = h.offsetWidth, two = m.offsetWidth, colon = t.offsetWidth, long = Math.max(end, hour(day(now - BACK)).length > 1 || hour(day(now - 60)).length > 1 ? two : 0);
        const size = 200 * Math.min(W * .86 / (end + colon + two), W * .96 / (2 * long + colon + two - end), H * .5 / 200), k = size / 200;
        const wideName = Math.min(W * .8, H * .72), title = L.title(ctx, wideName, `left:50%;top:50%;text-align:center`); bg.append(title); title.style.opacity = 0;
        // the time goes up and gets small, the name comes up from below
        const small = .34, goesTo = title.offsetHeight / 2 + size * small * .75;
        const show = (z, up = 0) => { t.style.fontSize = size * z + 'px'; t.style.transform = `translate(${W / 2 + (end - two - colon) * k * z / 2}px,calc(-50% - ${up}px))`; };
        show(1); t.style.visibility = '';
        L.run(ctx, [1100, (p) => set(now - BACK * Math.pow(1 - p, 2.6))], [220, () => set(now)],
          [460, (p) => { const e = L.io(p); show(1 - (1 - small) * e, goesTo * e); title.style.opacity = L.part(e, .35, 1); title.style.transform = `translate(-50%,${-50 + 30 * (1 - e)}%)`; }],
          [850, () => {}], [380, (p) => { bg.style.opacity = 1 - p; }]);
      });
    }
  });
})();
