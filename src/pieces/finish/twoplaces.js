import { App } from '../../stage/app';
import './_kit';
/* Finish "Two places, one end": half of you, half of Arun, one body at the cut, and one time that goes through both. Push the cut to see more of either. */
(() => {
  const FK = App.finishKit, P = '.v-finish-twoplaces', S = FK.scene;
  /* where a person stands from behind: head = middle of the head, h = head to feet, parts of the photo */
  const WHO = { liked09: { head: [.735, .385], h: .5, fx: 'none' }, liked38: { head: [.46, .345], h: .5, fx: 'none' }, liked102: { head: [.557, .43], h: .39, fx: 'none' }, liked84: { head: [.525, .43], h: .39, fx: 'none' } };
  const pair = (you, friend) => S(you + '+' + friend, { photo: you, friend, phone: { tone: 'light' }, laptop: { tone: 'light' } });
  App.add('finish', 'twoplaces', {
    css: FK.css('twoplaces') + `
${P} .half{position:absolute;top:0;bottom:0;overflow:hidden}
${P} .half .in{position:absolute;inset:0}
${P} .time{position:absolute;margin:0;white-space:nowrap;line-height:1}
${P} .who2{display:flex;justify-content:space-between;gap:24px}${P} .who2 span:last-child{text-align:right}
@media(min-width:800px){${P} .who2{justify-content:flex-start;gap:48px}${P} .who2 span:last-child{text-align:left}}`,
    mount(ctx) {
      const place = ctx.device === 'phone' ? { x: .5, home: .5 } : { x: .42, home: .42 }, page = FK.page(ctx, {
        id: 'twoplaces', kind: 'walk', line: '{me} and {friend}, done', big: (d) => d.to,
        meta: (d) => `<span class="who2"><span><b>${ctx.esc(App.me || 'You')} ${ctx.esc(d.me)}</b><br>${ctx.esc(d.what)}, ${d.min} min</span><span><b>${ctx.esc(d.friend)} ${ctx.esc(d.friendDid)}</b><br>${ctx.esc(d.friendCity)} (sample)</span></span>`,
        scenes: { home: [pair('liked09', 'liked102'), pair('liked38', 'liked84'), pair('liked38', 'liked102')] },
        make(e) {
          const { W, H } = e, X = place.home * W, headY = e.phone ? .375 : .37, T = App.kit.tones(ctx), left = [0, e.phone ? W : W * .6], right = e.phone ? [0, W] : [W * .3, W], two = [[e.s.photo, left], [e.s.friend || 'liked102', right]];
          const facts = (photo) => WHO[photo] || { head: [.5, .4], h: .6, fx: 'none' };
          // both bodies as tall as each other, the heads on one line, and no photo ever ends inside the screen
          const tall = Math.max(H * (e.phone ? .53 : .62), ...two.map(([n, [x0, x1]]) => { const f = App.photos[n], p = facts(n); return p.h * f.h * 1.05 * Math.max((X - x0) / (p.head[0] * f.w), (x1 - X) / ((1 - p.head[0]) * f.w), headY * H / (p.head[1] * f.h), (1 - headY) * H / ((1 - p.head[1]) * f.h)); }));
          /** One half: its own place, its own copy of the time behind the person. */
          const half = ([photo, [x0, x1]], c) => {
            const w = x1 - x0, f = App.photos[photo], p = facts(photo), k = tall / (p.h * f.h), box = ctx.el(`<div class="half" style="left:${x0}px;width:${w}px"><div class="in"></div></div>`), time = ctx.el('<div style="position:absolute;inset:0;background:linear-gradient(rgba(20,14,16,.5),rgba(20,14,16,.36) 26%,rgba(20,14,16,0) 48%)"><p class="d time" aria-hidden="true"></p></div>'); e.host.append(box);
            const live = c.live(box.firstChild, { photo, zoom: k / Math.max(w / f.w, H / f.h), pos: [p.head[0] + (.5 - (X - x0) / w) * w / (k * f.w), p.head[1] + (.5 - headY) * H / (k * f.h)], fx: p.fx, drift: 'none', depth: 0, text: time });
            return { box, live, x0, w, time: time.firstChild };
          };
          const a = half(two[0], e.ctx), b = half(two[1], ctx);
          const write = (t) => { for (const h of [a, b]) {     // the colon stands exactly on the cut
            const [l, r] = t.split(':'), n = h.time, wide = W * (e.phone ? .43 : .27); n.innerHTML = `<span>${ctx.esc(l)}</span><span style="display:inline-block;text-align:center">:</span><span>${ctx.esc(r)}</span>`; n.style.fontSize = '100px'; n.style.color = h === a && (facts(e.s.photo).dark || (e.s.own && e.s.phone.tone === 'dark')) ? T.dim : T.lit;
            const c = [...n.children].map((x) => x.offsetWidth || 60), size = Math.min(100 * wide / (Math.max(c[0], c[2]) + c[1] / 2), H * .32); n.style.fontSize = size + 'px';
            Object.assign(n.style, { left: X - h.x0 - (c[0] + c[1] / 2) * size / 100 + 'px', top: H * (e.phone ? .075 : .1) + 'px' }); } };
          write(e.text);
          const cut = (x, gap) => { for (const [h, r] of [[a, 0], [b, 1]]) { const at = x * W - h.x0; h.box.style.clipPath = r ? `inset(0 0 0 ${at}px)` : `inset(0 ${h.w - at}px 0 0)`; h.box.style.transform = gap ? `translateX(${(r ? 1 : -1) * gap}px)` : ''; } };
          cut(place.x);
          return { live: a.live, ready: Promise.all([a.live.ready, b.live.ready]), cut, top: 'light', end() { if (b.live.stop) b.live.stop(); },
            enter() { FK.run(ctx, 1200, (p) => cut(place.x, (1 - FK.out(p)) * W * .5)); } };
        }
      });
      const lim = page.phone ? [.06, .94] : [.31, .59];
      FK.hand(ctx, page.pic, { tap: page.next, each(x) { const p = page.now; if (p) { place.x = FK.cap(place.home + x / page.W, lim[0], lim[1]); p.cut(place.x); } } });
    }
  });
})();
