import { App } from '../../stage/app';
/* What the newer landing pages share: one full screen, the brand, one sentence, one button. The picture and its words are each version's own.
   landKit.page(ctx, {id, hint, line, go(done)}) -> { me, pic, sub, hint, tone('dark'|'light'), drag(fn) } */
App.landKit = {
  css: (P, more) => `
${P}{overflow:hidden}
${P} .pic{position:absolute;inset:0;overflow:hidden;isolation:isolate}
${P} .dusk{position:absolute;inset:auto 0 0;height:46%;z-index:3;pointer-events:none;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.3) 45%,rgba(0,0,0,.72))}
${P} .top{position:absolute;z-index:5;left:20px;right:20px;top:calc(12px + env(safe-area-inset-top));display:flex;justify-content:space-between;align-items:center;font-size:15px;min-height:32px;pointer-events:none}
${P} .top b{font-size:18px}${P} .top span{transition:opacity 500ms}${P} .used .top span{opacity:0}
${P} .low{position:absolute;z-index:5;left:20px;right:20px;bottom:calc(24px + env(safe-area-inset-bottom));pointer-events:none}${P} .low button{pointer-events:auto}
${P} .sub{font-size:calc(var(--t-s)*1.14);line-height:1.34;margin-bottom:18px;max-width:24em;text-wrap:pretty}
${P} .big{position:absolute;margin:0;white-space:nowrap}
@media(min-width:800px){${P} .top{left:40px;right:40px;top:22px}${P} .low{left:40px;right:40px;bottom:36px;display:flex;align-items:center;gap:30px}${P} .sub{order:2;margin:0;max-width:27em}${P} .low .btn{width:340px;padding-left:20px;padding-right:20px}
${P} .dusk{height:38%}}
@media(max-height:620px){${P} .sub{margin-bottom:12px;line-height:1.26}${P} .low{bottom:calc(16px + env(safe-area-inset-bottom))}}${more || ''}`,
  /** One of the lines, with the name when we know it. list: [[with name, without], ...] */
  line: (list) => { const l = list[Math.floor(Math.random() * list.length)]; return App.me ? l[0].replace(/\{me\}/g, App.me) : l[1]; },
  page(ctx, o) {
    const t = App.kit.tones(ctx), me = ctx.el(`<div style="position:absolute;inset:0"><div class="pic"></div><div class="dusk"></div><div class="top"><b>${App.name}</b><span>${ctx.esc(o.hint || '')}</span></div><div class="low"><p class="sub">${ctx.esc(o.line)}</p></div></div>`);
    const q = (s) => me.querySelector(s), low = q('.low');
    low.style.color = t.lit; q('.top').style.color = o.top === 'dark' ? t.dim : t.lit;
    let gone = false;
    low.append(ctx.btn({ text: ctx.data.goWords || 'Go', wide: ctx.device === 'phone', act: (from) => { if (gone) return; gone = true; Promise.resolve(o.go && !ctx.reduced ? o.go() : 0).then(() => ctx.go('workout', { from })); } }), ctx.link('Look around', 'go:today'));
    ctx.root.append(me);
    return { me, t, pic: q('.pic'), low, hint: q('.top span'), top: q('.top'),
      /** The two small texts at the top get dark or light, whatever is seen best on this photo. */
      seenOn(live) { return Promise.resolve(live.ready).then(() => { for (const el of [q('.top b'), q('.top span')]) { const light = App.kit.bright(ctx, live, el); el.style.color = light == null ? '' : light > .5 ? t.dim : t.lit; } }, () => {}); },
      /** Where the big words must end, so they never stand under the sentence or the button. */
      end: () => low.offsetTop - 16,
      /** fn(dx, dy, x, y, phase): the whole picture is the handle. */
      drag(fn) {
        let on = null; me.style.touchAction = 'none';
        ctx.on(me, 'pointerdown', (e) => { if (e.target.closest('button')) return; on = [e.clientX, e.clientY]; me.classList.add('used'); fn(0, 0, e.clientX, e.clientY, 'down'); });
        ctx.on(window, 'pointermove', (e) => { if (on) fn(e.clientX - on[0], e.clientY - on[1], e.clientX, e.clientY, 'move'); });
        for (const n of ['pointerup', 'pointercancel']) ctx.on(window, n, (e) => { if (on) { fn(e.clientX - on[0], e.clientY - on[1], e.clientX, e.clientY, 'up'); on = null; } });
      } };
  },
  subs: ['Same workout as a friend, each your own way, and you finish together.', 'You move here, a friend moves somewhere else, and you finish together.', 'Ten easy minutes. Your way, a friend beside you, one finish.'],
  /** After a break the page only says hello. No word about the days in between. */
  sub: () => App.data.back ? App.say('back.hello') : App.landKit.subs[Math.floor(Math.random() * 3)]
};
