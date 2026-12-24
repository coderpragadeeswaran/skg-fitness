import { App } from '../../stage/app';
import './_kit';
/* Wall "Knock twice": the next door is always a little open, you see the light of the next person. Two knocks on the picture and their words step out, in front of them.
   To the next person: the door opens. */
App.add('wall', 'knock', {
  css: App.wallKit.css('knock', `
& .front{position:absolute;margin:0;white-space:nowrap;z-index:3;pointer-events:none;visibility:hidden;text-shadow:0 .08em .26em rgba(0,0,0,var(--sh))}
& .up .front{visibility:visible}
& .up .lv-t .d{opacity:0}
& .tap{position:absolute;z-index:6;width:120px;height:120px;margin:-60px;border-radius:50%;border:3px solid rgba(255,255,255,.95);pointer-events:none}
& .jamb{position:absolute;top:0;bottom:0;left:-30px;width:30px;z-index:5;pointer-events:none;transform-origin:100% 0;background:linear-gradient(90deg,rgba(0,0,0,0),rgba(0,0,0,.5));border-right:3px solid rgba(255,255,255,.92)}
@media(max-width:799px){& .low{right:36px}& .head{right:78px}& .head p{position:absolute;left:0;top:var(--hy);width:300px;color:var(--wlit);text-shadow:0 0 10px rgba(0,0,0,.7)}& .head .lnk{margin-left:auto}}
@media(min-width:800px){& .low.r{right:84px}& .head{right:96px}}`),
  mount(ctx) {
    const K = App.wallKit, W = ctx.W, H = ctx.H, phone = ctx.device !== 'laptop', T = phone ? 66 : 60, B = phone ? 8 : 16;
    const jamb = ctx.el('<i class="jamb"></i>');
    /** The door: its edge goes from (x0, 0) to (x1, H). */
    const door = (b, x0, x1, side) => {
      b.put(b.el, { zIndex: 4, clipPath: side > 0 ? `polygon(${x0}px 0,${W}px 0,${W}px ${H}px,${x1}px ${H}px)` : `polygon(0 0,${x0}px 0,${x1}px ${H}px,0 ${H}px)` });
      jamb.style.transform = `translateX(${x0}px) skewX(${Math.atan((x1 - x0) / H)}rad)`;
    };
    let open = 0, knocks = 0;
    const edge = (p) => [K.mix(W - T * open, -30, p), K.mix(W - B * open, -90 * p, p)];
    const end = K.deck(ctx, 'knock', {
      order: [['p3', 'stone-arch'], ['p8', 'teal-stairs', 1], ['p7', 'sunday-room'], ['p4', 'corridor'], ['p2', 'on-the-mat', 1]], end: 'light-stairs', hint: 'Knock twice',
      build(g) {
        const L = K.LOOK[g.it.scene].b, pic = g.picture(undefined, phone ? { box: [W * L[0], g.y(L[1]), Math.min(W * L[2], W * .79 - W * L[0]), g.R * L[3]] } : {}), f = pic.big.cloneNode(true); f.className = 'd front'; f.setAttribute('aria-hidden', 'true'); f.style.maskImage = 'none'; f.style.setProperty('--sh', g.tone === 'dark' ? .16 : .45); g.host.append(f);
        g.set = (on, soft) => { g.el.classList.toggle('up', on); f.style.transform = on ? 'scale(1.04)' : ''; if (on && soft) ctx.anim(f, [{ transform: 'scale(.97)' }, { transform: 'scale(1.09)', offset: .45 }, { transform: 'scale(1.04)' }], { duration: 520, easing: 'out' }); };
        // a knock is a short light at the finger. The photo itself never shakes
        g.knock = (x, y) => { const l = ctx.el('<i class="tap"></i>'); l.style.left = x + 'px'; l.style.top = y + 'px'; g.el.append(l); ctx.anim(l, [{ opacity: .9, transform: 'scale(.3)' }, { opacity: 0, transform: 'scale(1)' }], { duration: 420, easing: 'out' }).finished.then(() => l.remove(), () => l.remove()); };
        knocks = 0;
      },
      tap(g, x, y) { if (App.wallKit.state.up[g.it.id]) return; g.knock(x, y); if (++knocks < 2) K.now.say('Once more'); else { knocks = 0; ctx.after(ctx.reduced ? 0 : 160, () => K.now.lift(g)); } },
      flow(p, a, b, d) {
        const D = K.now, nxt = D.page(D.at + 1);
        if (d > 0) { door(b, ...edge(p), 1); b.put(b.host, { transform: `translateX(${(1 - p) * W * .16}px)` }); if (b.pic) b.put(b.pic.words, { opacity: K.ease(.06, .4, p) }); }
        else { b.put(b.el, { zIndex: 6, clipPath: `polygon(0 0,${p * (W + 90)}px 0,${p * W}px ${H}px,0 ${H}px)` }); jamb.style.transform = `translateX(${p * (W + 90)}px) skewX(${-Math.atan(p * 90 / H)}rad)`; if (nxt) nxt.el.classList.add('off'); }
        jamb.style.opacity = 1 - K.ease(.9, 1, p);
      },
      rest(D, g) { ctx.root.style.setProperty('--hy', g.floor - 28 + 'px'); open = 0; jamb.style.opacity = 0; },
      near(D) {                                             // the next door goes ajar
        const b = D.page(D.at + 1); if (!b) return;
        b.el.classList.remove('off'); b.put(b.low, { opacity: 0 }); b.put(b.pic.words, { opacity: 0 }); b.put(b.host, { transform: `translateX(${W * .16}px)` });
        const t0 = performance.now(), at = D.at, go = () => { if (D.at !== at || D.held || b.el.classList.contains('off')) return false; open = ctx.reduced ? 1 : K.io(K.clamp((performance.now() - t0) / 700)); door(b, ...edge(0), 1); jamb.style.opacity = open; return open < 1; };
        if (go()) ctx.raf(go);
      }
    });
    ctx.root.append(jamb);
    return end;
  }
});
