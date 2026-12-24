import { App } from '../../stage/app';
import './_kit';
/* Half tonight: in the evening you get half a sentence. The clock runs, the sky over the roof gets light, and the morning brings the rest. */

App.add('greats', 'overnight', {
  css: App.greatKit.css('overnight') + `
.v-greats-overnight .in{color:var(--lite)}
.v-greats-overnight .sky{position:absolute;inset:0;overflow:hidden;background:rgb(0 0 0)}
.v-greats-overnight .dark{position:absolute;left:0;right:0;top:0;height:200%;background:linear-gradient(rgb(0 0 0/.9) 57%,rgb(0 0 0/.74) 67.5%,rgb(0 0 0/.22) 73%,rgb(0 0 0/0) 79%)}
.v-greats-overnight .low{background:linear-gradient(rgb(0 0 0/0) 52%,rgb(0 0 0/.7) 68%,rgb(0 0 0/.84))}
.v-greats-overnight .half{position:absolute}
.v-greats-overnight .clock{position:absolute;margin:0;font-size:16px}
.v-greats-overnight .by{margin-top:16px;padding-right:70px}
`,
  mount(ctx) {
    const K = App.greatKit, g = ctx.great, W = ctx.W, H = ctx.H, phone = ctx.device === 'phone';
    const left = phone ? 28 : Math.round(W * .1), w = phone ? W - 56 : Math.min(820, W * .66), [one, two] = K.halves(g.line);
    const ui = K.open(ctx, `<div class="sky"></div><div class="fill low"></div><p class="clock num"></p>
      <div class="half a"><p class="q d"></p></div><div class="half b">${two ? '<p class="q d"></p>' : ''}${K.by(g)}</div>`, leave);
    const sky = ui.$('.sky'), clock = ui.$('.clock'), a = ui.$('.a'), b = ui.$('.b'), qa = a.querySelector('.q'), qb = b.querySelector('.q'), by = ui.$('.by');
    // the line between land and sky lies in the middle: [x, y] in the photo
    const LINE = { road02: [.4, .76], liked77: [.55, .48], liked94: [.45, .57], liked05: [.4, .37], liked37: [.4, .47] };
    const s = App.kit.scene(ctx, 'greats', (x) => LINE[x.photo]), pic = K.place(ctx, s.photo, LINE[s.photo], 1.4);
    const dark = ctx.el('<div class="dark"></div>');
    sky.append(pic, dark);

    // the night half stands over the horizon, the morning half under it, both the same size
    const big = g.line.length < 20 ? (phone ? 46 : 70) : (phone ? 33 : 48), low = Math.round(H * .57);
    a.style.cssText = b.style.cssText = `left:${left}px;width:${w}px`;
    K.words(qa, one, w, H * .22, big);
    if (qb) {
      K.words(qb, two, w, H - low - 104, big, (x) => `<span class="w">${x}</span>`);
      const fs = Math.min(parseFloat(qa.style.getPropertyValue('--fs')) || big, parseFloat(qb.style.getPropertyValue('--fs')) || big);
      qa.style.setProperty('--fs', fs);
      qb.style.setProperty('--fs', fs);
    }
    a.style.bottom = Math.round(H * .6) + 'px';
    b.style.top = Math.min(low, H - 26 - (b.offsetHeight || 180)) + 'px';
    clock.style.cssText = `left:${left}px;top:calc(${phone ? 22 : 36}px + env(safe-area-inset-top))`;

    // 22:40 to 6:50, slow, fast, slow
    const io = (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
    const show = (p) => {
      const m = Math.round((22 * 60 + 40 + 490 * p) / 5) * 5 % 1440, text = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
      if (clock.dataset.is !== text) { clock.dataset.is = text; clock.innerHTML = ctx.digits(text); }
    };
    const T = { night: 480, rise: 1350, long: 1450 };
    show(ctx.reduced ? 1 : 0);
    if (!ctx.reduced) {
      let t0 = 0;
      ctx.raf((t) => { t0 = t0 || t; const p = Math.min(1, Math.max(0, (t - t0 - T.rise) / T.long)); show(io(p)); return p < 1; });
    }
    K.move(ctx, ui.box, [{ opacity: 0 }, { opacity: 1 }], T.night);
    K.move(ctx, dark, [{ transform: 'none' }, { transform: `translateY(${-H}px)` }], T.long + 150, 'io', T.rise);
    K.move(ctx, pic, [{ transform: 'scale(1.09) translateY(1.5%)' }, { transform: 'scale(1)' }], 13000, 'cubic-bezier(.15,.5,.4,1)');
    const words = ui.all('.w'), step = Math.min(110, 700 / Math.max(1, words.length)), t1 = T.rise + T.long * .68;
    words.forEach((el, i) => K.move(ctx, el, [{ opacity: 0 }, { opacity: 1 }], 190, 'linear', t1 + i * step));
    const end = t1 + words.length * step;
    K.move(ctx, by, [{ opacity: 0 }, { opacity: 1 }], 340, 'io', end + 120);
    ui.stay(end + K.read(g.line));

    /* The night goes up like a blind, and it is your day. */
    function leave() {
      K.move(ctx, ui.$('.x'), { opacity: 0 }, 160);
      return K.move(ctx, ui.box, { transform: 'translateY(-101%)' }, 640, 'io2');
    }
  }
});
