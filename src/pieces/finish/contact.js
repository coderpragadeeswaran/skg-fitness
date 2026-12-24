import { App } from '../../stage/app';
import './_kit';
/* Finish "Red pencil": a strip of film from today. The best frame gets a red ring by hand. Pull the strip up: the next frame. */
(() => {
  const FK = App.finishKit, P = '.v-finish-contact', S = FK.scene, RED = '#F2302E';     // a real grease pencil is red in every theme
  const frame = (id, text, more, wide) => S(id, { phone: { text, zoom: 1, ...more }, laptop: { zoom: 1, ...wide } });
  App.add('finish', 'contact', {
    css: FK.css('contact') + `
${P} .pic{background:rgba(0,0,0,1)}
${P} .shot,${P} .near{position:absolute;overflow:hidden}
${P} .near img{width:100%;height:100%;object-fit:cover}
${P} .near::after{content:"";position:absolute;inset:0;background:rgba(0,0,0,.42)}
${P} .edge{position:absolute;left:0;width:34px;pointer-events:none;color:var(--lit)}
${P} .edge i{position:absolute;left:5px;width:11px;top:0;bottom:0;opacity:.2;background:repeating-linear-gradient(currentColor 0 15px,transparent 15px 31px)}
${P} .edge span{position:absolute;left:17px;writing-mode:vertical-rl;font-size:13px;line-height:15px;opacity:.72;white-space:nowrap}
${P} .ring{position:absolute;left:0;top:0;z-index:3;overflow:visible;pointer-events:none}
${P} .ring path{fill:none;stroke-linecap:round;stroke-linejoin:round}
${P} .note{position:absolute;z-index:3;margin:0;font-family:'F-BethEllen',cursive;font-size:27px;line-height:1;transform:rotate(-7deg);white-space:nowrap;pointer-events:none}`,
    mount(ctx) {
      const { W, H } = ctx, phone = ctx.device === 'phone', left = 34, gap = 14, y0 = phone ? Math.max(48, H * .062) : 34, fh = phone ? H - y0 - 190 : H - 130, step = fh + gap;
      const page = FK.page(ctx, {
        id: 'contact', kind: 'ride', line: 'Took the bike',
        scenes: {
          ride: [frame('city-lights', { x: .05, y: .03, w: .9, h: .24 }), frame('night-ride', { x: .05, y: .035, w: .9, h: .3 }, {}, { text: { x: .04, y: .1, w: .33, h: .6 } }), frame('passage', { x: .05, y: .04, w: .9, h: .26 }, { pos: [.44, .5], small: { y: .8 } }), frame('handlebar', { x: .06, y: .05, w: .88, h: .3 })],
          walk: ['evening-street', 'corridor', 'roof'], home: ['liked56', 'liked11', 'liked58', 'red-wall', 'carpet', 'dancer']
        },
        make(e) {
          const w = W - left - (phone ? 8 : 40), dev = phone ? 'phone' : 'laptop', set = (n, y) => Object.assign(n.style, { left: left + 'px', top: y + 'px', width: w + 'px', height: fh + 'px' });
          const shot = ctx.el('<div class="shot"><div class="lay"></div></div>'); set(shot, y0); e.host.append(shot);
          e.near.forEach((s, i) => { const n = ctx.el('<div class="near"><img alt=""></div>'), pos = s[dev].pos || [.5, .5]; n.firstChild.src = ctx.img(s.photo, 'full'); n.firstChild.style.objectPosition = `${pos[0] * 100}% ${pos[1] * 100}%`; set(n, y0 + (i ? step : -step)); e.host.append(n); });
          const edge = ctx.el('<div class="edge" aria-hidden="true"><i></i></div>'), no = 12 + (e.first ? 0 : Math.round(Math.random() * 20)); Object.assign(edge.style, { top: y0 - step + 'px', height: step * 3 + 'px' });
          for (let i = 0; i < 6; i++) edge.append(Object.assign(ctx.el('<span></span>'), { textContent: i % 2 ? `${no + (i >> 1)}A` : `Even 400   ${no + (i >> 1)}`, style: `top:${(i * step / 2 + 30).toFixed(0)}px` }));
          e.host.append(edge);
          const pic = FK.picture({ ...e, host: shot.firstChild }, { W: w, H: fh, device: dev, max: 3 });
          // the ring: once around and a bit more, as a hand does it
          const ring = ctx.el('<svg class="ring" aria-hidden="true"><path></path><path></path></svg>'), note = ctx.el('<p class="note" aria-hidden="true">this one</p>');
          note.style.color = RED; shot.append(ring, note); ring.setAttribute('width', w); ring.setAttribute('height', fh);
          const aim = () => {
            const own = e.s.own, f = App.photos[e.s.photo], p = own ? null : f.person, h = p ? pic.live.px([p.x + p.w / 2, p.y + p.h / 2]) : [w / 2, fh * .5], head = f.head && !own ? pic.live.px(f.head) : [h[0], h[1] - 60];
            const ry = FK.cap(p ? p.h * f.h * pic.live.box.k * .56 : fh * .28, 90, fh * (phone ? .25 : .3)), rx = Math.min(FK.cap(p ? p.w * f.w * pic.live.box.k * .56 : w * .36, 74, w * .43), ry * 1.2);
            const cx = FK.cap(phone ? h[0] : (h[0] + head[0]) / 2, rx * 1.12 + 6, w - rx * 1.12 - 6), cy = FK.cap(Math.min(h[1], head[1] + ry * .8), ry + 12, fh - ry - 30), turn = (off) => { let d = ''; for (let i = 0; i <= 46; i++) { const a = -2.3 + i / 46 * 7.35, g = 1 + .035 * Math.sin(a * 2.1 + off) + (i / 46) * .075; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rx * g + off * 1.4).toFixed(1) + ' ' + (cy + Math.sin(a - .12) * ry * g + off).toFixed(1); } return d; };
            [...ring.children].forEach((n, i) => { n.setAttribute('d', turn(i * 1.3)); n.setAttribute('pathLength', 1); n.setAttribute('stroke', RED); n.setAttribute('stroke-width', i ? 2 : 5.5); n.setAttribute('stroke-dasharray', '1 1'); n.setAttribute('stroke-opacity', i ? .7 : .93); });
            Object.assign(note.style, { left: FK.cap(cx + rx * .3, 10, w - 120) + 'px', top: FK.cap(cy + ry * 1.1, 0, fh - 32) + 'px' });
          };
          const draw = (v) => { for (const n of ring.children) n.setAttribute('stroke-dashoffset', 1 - v); note.style.clipPath = `inset(-40% ${100 - FK.cap(v * 2.4 - 1.4, 0, 1) * 108}% -40% -8%)`; };
          draw(0);
          return { live: pic.live, ready: pic.ready, pic, low: y0 + 6 + W * 1.25, top: 'light', write(t) { pic.word(t); },
            enter() { aim(); FK.run(ctx, 1050, (v) => draw(FK.io(v)), 350); } };
        },
        swap: (old, neu) => Promise.all([ctx.anim(old.host, [{ transform: `translateY(${off}px)` }, { transform: `translateY(${-step}px)` }], { duration: 900, easing: 'io', fill: 'forwards' }).finished,
          ctx.anim(neu.host, [{ transform: `translateY(${step + off}px)` }, { transform: 'none' }], { duration: 900, easing: 'io' }).finished])
      });
      let off = 0;
      FK.hand(ctx, page.pic, { tap: page.next, each(x, y) { off = FK.cap(y, -step * .5, 60); if (page.now) page.now.host.style.transform = Math.abs(off) < .3 ? '' : `translateY(${off.toFixed(1)}px)`; }, up(x, y) { if (y < -70 && Math.abs(y) > Math.abs(x)) page.shuffle(); } });
    }
  });
})();
