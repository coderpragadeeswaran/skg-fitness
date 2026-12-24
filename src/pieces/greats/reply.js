import { App } from '../../stage/app';
import './_kit';
/* Two bad days: what you said last night stands in the dark of a staircase. The camera goes up to the light, and there is their sentence.
   Same size, same weight. The year stands there, so nobody thinks they write to you. */

App.add('greats', 'reply', {
  css: App.greatKit.css('reply') + `
.v-greats-reply .in{color:var(--lite)}
.v-greats-reply .stairs{position:absolute;inset:0;overflow:hidden;background:rgb(0 0 0)}
.v-greats-reply .dim{background:linear-gradient(100deg,rgb(0 0 0/.6) 30%,rgb(0 0 0/.42) 62%,rgb(0 0 0/.08)),linear-gradient(0deg,rgb(0 0 0/.6),rgb(0 0 0/0) 30%)}
.v-greats-reply .one{position:absolute;left:0;top:0}
.v-greats-reply .name{margin:0 0 10px;white-space:nowrap;font-size:15px;line-height:1.4}
.v-greats-reply .name .sample{color:inherit;opacity:.75;margin-left:10px}
.v-greats-reply .by{margin-top:16px}
`,
  mount(ctx) {
    const K = App.greatKit, g = ctx.great, W = ctx.W, H = ctx.H, phone = ctx.device === 'phone';
    const mood = /bad/.test(g.moment) ? 'bad' : /miss/.test(g.moment) ? 'missed' : 'tired';
const own = 'Life was full. It happens.';
    const ui = K.open(ctx, `<div class="stairs"></div><div class="fill dim"></div>
      <div class="one you"><p class="name t">The last days</p><p class="q d"></p></div>
      <div class="one they"><p class="q d"></p>${K.by(g)}</div>`, leave);
    const you = ui.$('.you'), they = ui.$('.they'), by = ui.$('.by'), stairs = ui.$('.stairs'), dim = ui.$('.dim'), [mine, theirs] = ui.all('.q');

    // both the same size: the longer sentence decides
    const w = phone ? W - 72 : Math.min(560, W * .42), big = phone ? 30 : 38;
    you.style.width = they.style.width = w + 'px';
    K.words(theirs, g.line, w, H * .36, big, (x) => `<span class="w">${x}</span>`);
    K.words(mine, own, w, H * .16, big);
    const fs = Math.min(parseFloat(mine.style.getPropertyValue('--fs')) || big, parseFloat(theirs.style.getPropertyValue('--fs')) || big);
    mine.style.setProperty('--fs', fs);
    theirs.style.setProperty('--fs', fs);
    const words = ui.all('.w');

    const a = phone ? [24, Math.round(Math.max(28, H * .11))] : [Math.round(W * .08), Math.round(H * .2)];
    const b = phone ? [48, a[1] + (you.offsetHeight || 100) + Math.round(H * .075)] : [Math.round(W * .35), Math.round(H * .2) + (you.offsetHeight || 120) + 34];
    const go = (p, more) => `translate(${p[0]}px,${p[1] + (more || 0)}px)`;
    you.style.transform = go(a);
    they.style.transform = go(b);

    // the lamp in the fog, the sun between the trees: you walk towards the light
    const at = App.kit.scene(ctx, 'greats', (s) => ['liked22', 'liked33', 'liked14'].includes(s.photo)), view = at[phone ? 'phone' : 'laptop'], dark = { pos: [view.pos[0], .8], zoom: 1.35 }, light = { pos: view.pos, zoom: 1.05 };
    const live = ctx.live(stairs, Object.assign({ photo: at.photo, drift: 'slow', depth: 1, layers: false, fx: 'none' }, ctx.reduced ? light : dark));
    const lift = Math.round(H * .24);
    K.move(ctx, ui.box, [{ opacity: 0 }, { opacity: 1 }], 380);
    K.move(ctx, you, [{ transform: go(a, lift) }, { transform: go(a) }], 1500, 'io', 900);
    if (!ctx.reduced) ctx.after(900, () => { if (!ui.gone && live && live.to) live.to(light, 2100); });
    K.move(ctx, mine, [{ opacity: 1 }, { opacity: .66 }], 700, 'io', 1800);
    const step = Math.min(120, 1150 / words.length), t0 = 1750;
    words.forEach((el, i) => K.move(ctx, el, [{ opacity: 0 }, { opacity: 1 }], 170, 'linear', t0 + i * step));
    const end = t0 + words.length * step;
    K.move(ctx, by, [{ opacity: 0 }, { opacity: 1 }], 320, 'io', end + 120);
    ui.stay(end + K.read(g.line) + 900);

    /* Both go up together, up the stairs. */
    function leave() {
      const up = -Math.round(H * .35);
      K.move(ctx, you, [K.now(you), { transform: go(a, up), opacity: 0 }], 520, 'drop');
      K.move(ctx, they, [K.now(they), { transform: go(b, up), opacity: 0 }], 520, 'drop');
      return K.move(ctx, ui.box, { opacity: 0 }, 420, 'io', 330);
    }
  }
});
