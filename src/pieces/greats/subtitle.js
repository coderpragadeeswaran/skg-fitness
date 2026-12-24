import { App } from '../../stage/app';
import './_kit';
/* Subtitle: the page turns into a film. A real place where nobody is, and one line under it. Hard cuts, no fades. */

App.add('greats', 'subtitle', {
  css: App.greatKit.css('subtitle') + `
.v-greats-subtitle .in{color:var(--lite)}
.v-greats-subtitle .film{position:absolute;inset:0;overflow:hidden;opacity:0;background:rgb(0 0 0)}
.v-greats-subtitle .dim{background:linear-gradient(rgb(0 0 0/0) 30%,rgb(0 0 0/.1) 44%,rgb(0 0 0/.34) 58%,rgb(0 0 0/.74) 74%,rgb(0 0 0/.88) 84%)}
.v-greats-subtitle .band{position:absolute;left:0;right:0;background:rgb(0 0 0)}
.v-greats-subtitle .q{position:absolute;text-align:center;font-weight:max(480,calc(var(--d-w)*.74));text-shadow:0 1px 3px rgb(0 0 0/.75)}
.v-greats-subtitle .by{position:absolute;left:24px;right:104px}
`,
  mount(ctx) {
    const K = App.greatKit, g = ctx.great, W = ctx.W, H = ctx.H, phone = ctx.device === 'phone';
    const up = Math.round(H * (phone ? .075 : .1)), low = Math.max(phone ? 112 : 104, Math.round(H * .145));
    const w = phone ? W - 44 : Math.min(860, W - 260);
    const ui = K.open(ctx, `<div class="film"></div><div class="fill dim" style="opacity:0"></div><p class="q d"></p>
      <div class="band" style="top:0;height:${up}px"></div><div class="band low" style="bottom:0;height:${low}px">${K.by(g)}</div>`, leave);
    const [topBand, lowBand] = ui.all('.band'), film = ui.$('.film'), dim = ui.$('.dim'), q = ui.$('.q'), by = ui.$('.by');
    by.style.top = '16px';

    // another photo for another day. The first two have their own best view, the others show their focus
    const best = { wide02: { pos: phone ? [.3, .56] : [.42, .56], zoom: 1.12, fx: 'dust' }, road02: { pos: phone ? [.36, .5] : [.42, .52], zoom: 1.08 } };
    const s = App.kit.scene(ctx, 'greats'), shot = { photo: s.photo, ...(best[s.photo] ?? { pos: s[phone ? 'phone' : 'laptop'].pos, zoom: 1.03 }) };
    const live = ctx.live(film, Object.assign({ drift: 'in', depth: 1, layers: false }, shot));

    q.style.cssText = `left:${(W - w) / 2}px;width:${w}px;bottom:${low + (phone ? 14 : 18)}px`;
    const cut = K.halves(g.line), one = g.line.split(/\s+/).length < 6 ? 99 : cut[0].split(/\s+/).length;
    K.words(q, g.line, w, H * .34, g.line.length < 20 ? (phone ? 32 : 40) : (phone ? 26 : 34), (x, line, i) => `<span class="w${i >= one ? ' two' : ''}">${x}</span>`);
    const first = ui.all('.w:not(.two)'), second = ui.all('.two');

    const snap = (el, at) => K.move(ctx, el, [{ opacity: 0 }, { opacity: 1 }], 1, 'linear', at);          // a cut, not a fade
    const t2 = 980 + (second.length ? Math.min(1500, 420 + first.length * 190) : 0);
    K.move(ctx, topBand, [{ transform: 'translateY(-101%)' }, { transform: 'none' }], 380, 'io2');
    K.move(ctx, lowBand, [{ transform: 'translateY(101%)' }, { transform: 'none' }], 380, 'io2');
    snap(film, 400); snap(dim, 400);
    first.forEach((x) => snap(x, 980));
    second.forEach((x) => snap(x, t2));
    snap(by, t2 + 520);
    ui.stay(t2 + 520 + K.read(g.line));

    /* Cut to black, then the film bands open and the page is there. */
    function leave() {
      ctx.root.style.background = 'rgb(0 0 0)';
      [film, dim, q, by, ui.$('.x')].forEach((el) => { el.style.visibility = 'hidden'; });
      if (live && live.stop) live.stop();
      return new Promise((ok) => ctx.after(170, () => {
        ctx.root.style.background = '';
        // two halves of black open like a shutter
        topBand.style.height = lowBand.style.height = '50.2%';
        K.move(ctx, topBand, [{ transform: 'none' }, { transform: 'translateY(-101%)' }], 460, 'io2');
        K.move(ctx, lowBand, [{ transform: 'none' }, { transform: 'translateY(101%)' }], 460, 'io2').then(ok);
      }));
    }
  }
});
