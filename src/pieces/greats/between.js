import { App } from '../../stage/app';
import './_kit';
/* Between two lines: the page itself moves apart, and in the gap stands one sentence. Nothing lies on top of your plan. */

App.add('greats', 'between', {
  css: App.greatKit.css('between') + `
.v-greats-between .gap{position:absolute;left:0;right:0;overflow:hidden;color:var(--ink);background:linear-gradient(rgb(0 0 0/.42),rgb(0 0 0/.12) 9px,rgb(0 0 0/0) 26px),linear-gradient(0deg,rgb(255 255 255/.16),rgb(255 255 255/0) 5px),var(--bg2)}
.v-greats-between .held{position:absolute}
.v-greats-between .by{margin-top:16px;padding-right:76px}
.v-greats-between .x{bottom:14px}
.v-greats-between-low{position:absolute;inset:0;overflow:hidden;pointer-events:none}
`,
  mount(ctx) {
    const K = App.greatKit, g = ctx.great, W = ctx.W, H = ctx.H, phone = ctx.device === 'phone';
    const pg = K.home(), left = phone ? 26 : Math.round(W * .16), w = phone ? W - 52 : Math.round(W * .68);
    const ui = K.open(ctx, `<div class="gap"><div class="held" style="left:${left}px;width:${w}px"><p class="q d"></p>${K.by(g)}</div></div>`, leave);
    const gap = ui.$('.gap'), held = ui.$('.held'), q = ui.$('.q');
    K.words(q, g.line, w, H * .36, g.line.length < 20 ? (phone ? 40 : 54) : (phone ? 28 : 38));
    gap.append(ui.$('.x'));                                                // the way out stands in the gap
    ui.$('.x').style.right = Math.max(12, left - 12) + 'px';

    const size = Math.round(Math.min(H * .66, (held.offsetHeight || 150) + (phone ? 58 : 72)));
    const at = seam(pg), up = Math.round(Math.max(at + size - (H - 64), Math.min(at - 64, size * .5))), down = size - up;
    gap.style.cssText = `top:${at - up}px;height:${size}px`;
    held.style.top = Math.round((size - held.offsetHeight) / 2) + 'px';

    const low = lowerHalf(pg, at);
    const shut = `inset(${up}px 0 ${down}px 0)`, open = 'inset(0px 0 0px 0)';
    gap.style.clipPath = shut;
    if (ctx.reduced) apart(1); else (low ? low.ready : Promise.resolve()).then(() => { if (ctx.alive && !ui.gone) apart(920); });
    ui.stay(1000 + K.read(g.line));

    function apart(ms) {
      if (low) { low.el.style.visibility = 'visible'; K.move(ctx, low.el, [{ transform: 'none' }, { transform: `translateY(${down}px)` }], ms); }
      K.move(ctx, pg, [{ transform: 'none' }, { transform: `translateY(${-up}px)` }], ms);
      K.move(ctx, gap, [{ clipPath: shut }, { clipPath: open }], ms);
      K.move(ctx, held, [{ transform: 'scale(.965)' }, { transform: 'none' }], ms + 250, 'out');
    }
    /* The page closes again, to the pixel. */
    function leave() {
      if (low) K.move(ctx, low.el, { transform: 'none' }, 620);
      K.move(ctx, pg, { transform: 'none' }, 620);
      return K.move(ctx, gap, { clipPath: shut }, 620);
    }

    /* The height where the page can open without cutting a line of text. */
    function seam(page) {
      const want = H * .47;
      if (!page) return Math.round(want);
      const rows = [...page.querySelectorAll('h1,h2,h3,p,a,button,input,.d,.t,.num,.btn,.th-tag,.sample,[data-person]')].map((e) => e.getBoundingClientRect())
        .filter((r) => r.height > 4 && r.height < H * .4 && r.bottom > 0 && r.top < H);
      let best = want, least = Infinity;
      for (let y = H * .33; y < H * .62; y += 2) {
        const cuts = rows.reduce((n, r) => n + (r.top + 1 < y && r.bottom - 1 > y ? 10 + Math.min(y - r.top, r.bottom - y) : 0), 0) + Math.abs(y - want) * .04;
        if (cuts < least) { least = cuts; best = y; }
      }
      return Math.round(best);
    }
    /* A second print of the page, of which only the part under the seam is seen. It lives on the stage while the gap is open. */
    function lowerHalf(page, y) {
      if (!page || !page.parentNode) return null;
      const copy = page.cloneNode(true), a = [...page.querySelectorAll('*')], b = [...copy.querySelectorAll('*')];
      copy.removeAttribute('data-scene');
      copy.removeAttribute('tabindex');
      copy.removeAttribute('id');
      a.forEach((e, i) => {
        const c = b[i];
        c.removeAttribute('id');
        for (const k of Object.keys(e)) if (k[0] === '_') c[k] = e[k];      // what the core keeps on buttons and people
        if (e.tagName === 'CANVAS' && e.width) { try { c.width = e.width; c.height = e.height; c.getContext('2d').drawImage(e, 0, 0); } catch (err) { /* stays empty */ } }
        if (e.tagName === 'VIDEO') { try { const s = document.createElement('canvas'); s.width = e.videoWidth; s.height = e.videoHeight; s.getContext('2d').drawImage(e, 0, 0); s.className = c.className; s.style.cssText = c.style.cssText; c.replaceWith(s); } catch (err) { /* stays */ } }
      });
      const moving = page.getAnimations ? page.getAnimations({ subtree: true }) : [];
      moving.forEach((m) => {                                              // things that stand where an animation left them
        const e = m.effect && m.effect.target, i = m.effect && !m.effect.pseudoElement ? a.indexOf(e) : -1;
        if (i < 0) return;
        const s = getComputedStyle(e);
        Object.assign(b[i].style, { animation: 'none', transform: s.transform, opacity: s.opacity, clipPath: s.clipPath });
      });
      const el = document.createElement('div');
      el.className = 'v-greats-between-low';
      el.inert = true;
      el.setAttribute('aria-hidden', 'true');
      el.style.cssText = `visibility:hidden;clip-path:inset(${y}px 0 0 0)`;
      el.append(copy);
      page.after(el);
      ctx.off(() => el.remove());
      copy.scrollTop = page.scrollTop;
      a.forEach((e, i) => { if (e.scrollTop) b[i].scrollTop = e.scrollTop; if (e.scrollLeft) b[i].scrollLeft = e.scrollLeft; });
      const pairs = a.map((e, i) => [e, b[i]]).filter((p) => p[0].classList.contains('lv'));
      if (pairs.length && !ctx.reduced) ctx.raf(() => { for (const [e, c] of pairs) if (c.style.transform !== e.style.transform) c.style.transform = e.style.transform; });
      const pictures = [...copy.querySelectorAll('img')].map((i) => (i.decode ? i.decode().catch(() => {}) : 0));
      return { el, ready: Promise.race([Promise.all(pictures), new Promise((ok) => ctx.after(260, ok))]) };
    }
  }
});
