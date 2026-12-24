import { App } from '../../stage/app';
import './_kit';
/* Landing "Through the letters": first you see them only through the words. Then the words open and you are with them. */
(() => {
  const K = App.landKit, P = '.v-landing-open';
  const PICS = [
    { photo: 'liked23', phone: [[.5, .45], [.5, .42]], laptop: [[.5, .45], [.5, .45]] }, { photo: 'wide03', phone: [[.33, .5], [.5, .42]], laptop: [[.5, .45], [.5, .45]] },
    { photo: 'ride02', phone: [[.52, .45], [.5, .42]], laptop: [[.5, .45], [.5, .45]] }, { photo: 'liked38', phone: [[.45, .5], [.5, .45]], laptop: [[.5, .45], [.5, .45]] },
  ];
  App.add('landing', 'open', {
    css: K.css(P, `${P} svg{position:absolute;inset:0;width:100%;height:100%;z-index:4;pointer-events:none}
${P} text{font-family:var(--d);font-weight:var(--d-w);font-stretch:var(--d-wd);font-variation-settings:var(--d-vs);letter-spacing:var(--d-ls)}
${P} .top,${P} .low{transition:color 500ms}`),
    mount(ctx) {
      const { W, H } = ctx, phone = ctx.device === 'phone', page = K.page(ctx, { hint: 'Hold to look through', line: K.sub() }), seen = App.kit.scene(ctx, 'landing', (s) => PICS.some((p) => p.photo === s.photo)), one = PICS.find((p) => p.photo === seen.photo), v = one[phone ? 'phone' : 'laptop'];
      const cam = App.kit.aim(one.photo, W, H, { p: v[0], s: v[1], part: 1 }), live = ctx.live(page.pic, { photo: one.photo, ...cam, fx: 'none', drift: 'in', depth: 0 });
      const text = K.line([['Hey\n{me}', 'Hey\nyou'], ['Join\nus,\n{me}', 'Join\nus'], ['There\nyou\nare', 'There\nyou\nare']]), probe = ctx.el('<p class="d big" style="visibility:hidden"></p>'); page.pic.append(probe);
      const b = App.kit.big(ctx, probe, text, W * (phone ? .94 : .7), H * (phone ? .62 : .66)), top = H * (phone ? .42 : .43) - b.height / 2; probe.remove();
      const svg = ctx.el(`<svg aria-label="${ctx.esc(text.replace(/\n/g, ' '))}" role="img" viewBox="0 0 ${W} ${H}"><defs><mask id="even-open" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/><g>${b.rows.map((r, i) => `<text x="${W / 2}" y="${(top + b.lead * b.size * (i + .5) + b.size * .34).toFixed(1)}" text-anchor="middle" font-size="${b.size.toFixed(1)}" fill="#000">${ctx.esc(r)}</text>`).join('')}</g></mask></defs><rect width="${W}" height="${H}" fill="var(--bg)" mask="url(#even-open)"/></svg>`);
      page.me.append(svg);
      const g = svg.querySelector('g'), ink = () => { for (const el of page.top.children) el.style.color = 'var(--ink)'; page.low.style.color = 'var(--ink)'; }, lit = () => { page.low.style.color = page.t.lit; page.top.style.color = ''; page.seenOn(live); };
      const mid = [W / 2, top + b.height * (b.rows.length > 1 ? .28 : .5)];
      const set = (p) => { const z = 1 + Math.pow(p, 3) * 34, m = `translate(${mid[0]} ${mid[1]}) scale(${z.toFixed(3)}) translate(${-mid[0]} ${-mid[1]})`; g.setAttribute('transform', m); svg.style.opacity = p > .82 ? ((1 - p) / .18).toFixed(3) : 1; svg.style.visibility = p >= 1 ? 'hidden' : ''; };
      let p = 0, goal = 0; set(0); ink();
      const to = (x) => { goal = x; if (x) ctx.after(420, () => goal && lit()); else ink(); if (ctx.reduced) { p = x; set(p); } };
      ctx.raf((t, dt) => { if (p !== goal) { p = goal > p ? Math.min(goal, p + dt / 1500) : Math.max(goal, p - dt / 900); set(p); } return true; });
      Promise.resolve(live.ready).then(() => ctx.after(ctx.reduced ? 1200 : 2100, () => to(1)));
      page.drag((dx, dy, x, y, what) => { if (what === 'down' && p >= 1) to(0); else if (what === 'up') ctx.after(700, () => to(1)); });
      return () => live.stop && live.stop();
    }
  });
})();
