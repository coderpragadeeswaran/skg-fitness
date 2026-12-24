import { App } from '../../stage/app';
import './_kit';
/* At talking speed: the page steps back, words come as fast as a person says them. The newest line always stands at eye level. */

App.add('greats', 'spoken', {
  css: App.greatKit.css('spoken') + `
.v-greats-spoken .veil{background:var(--ground)}
.v-greats-spoken .say{position:absolute;top:0}
.v-greats-spoken .q{font-weight:max(400,calc(var(--d-w)*.58))}
.v-greats-spoken .q b{font-weight:max(660,var(--d-w))}
.v-greats-spoken .by{margin-top:26px}
`,
  mount(ctx) {
    const K = App.greatKit, g = ctx.great, W = ctx.W, H = ctx.H, phone = ctx.device === 'phone';
    const left = phone ? 28 : Math.round(W * .29), width = phone ? W - 56 : Math.min(680, W * .54);
    const ui = K.open(ctx, `<div class="fill veil"></div><div class="say" style="left:${left}px;width:${width}px"><p class="q d"></p>${K.by(g)}</div>`, leave);
    const say = ui.$('.say'), veil = ui.$('.veil'), q = ui.$('.q'), by = ui.$('.by');

    // the voice leans on the last word before a breath, as every voice does
    const all = g.line.trim().split(/\s+/), breath = (i) => i === all.length - 1 || /[.,;:!?]$/.test(all[i]);
    const strong = (i) => (breath(i) && /\w{2}/.test(all[i])) || (i === all.length - 2 && !/\w/.test(all[i + 1]));
    K.words(q, g.line, width, H * .5, g.line.length < 20 ? (phone ? 50 : 72) : (phone ? 34 : 42),
      (word, line, i) => `<span class="w">${strong(i) ? `<b>${word}</b>` : word}</span>`);
    const words = ui.all('.w'), lines = ui.all('.l');

    // when every word is said
    const say1 = all.map((x) => Math.min(430, Math.max(150, 80 + 40 * x.replace(/\W/g, '').length)));
    const rest = all.map((x, i) => (i === all.length - 1 ? 0 : /[.;:!?]$/.test(x) ? 520 : /,$/.test(x) ? 360 : 0));
    const sum = (a) => a.reduce((x, y) => x + y, 0), slow = Math.min(1, 3300 / (sum(say1) + sum(rest)));
    let t = 520;
    const at = all.map((x, i) => { const now = t; t += (say1[i] + rest[i]) * slow; return now; });
    const end = t + 420;

    const middle = Math.max(24, H * .43 - say.offsetHeight / 2), eye = H * .4;
    const spot = (i) => eye - lines[i].offsetTop - lines[i].offsetHeight / 2;
    let y = ctx.reduced ? middle : spot(0), want = y;
    const put = () => { say.style.transform = `translateY(${y.toFixed(2)}px)`; };
    put();
    K.move(ctx, veil, [{ opacity: 0 }, { opacity: .97 }], 460);
    words.forEach((w, i) => K.move(ctx, w, [{ opacity: 0 }, { opacity: 1 }], 130, 'linear', at[i]));
    K.move(ctx, by, [{ opacity: 0 }, { opacity: 1 }], 320, 'io', end);
    if (!ctx.reduced) {
      let no = 0;
      lines.forEach((l, i) => {
        const first = no;
        no += l.querySelectorAll('.w').length;
        if (!i) return;
        ctx.after(at[first] - 130, () => { want = spot(i); });
        ctx.anim(lines[i - 1], [{ opacity: 1 }, { opacity: .5, offset: .25 }, { opacity: .5, offset: .6 }, { opacity: 1 }], { duration: end + 500 - at[first], delay: at[first], easing: 'linear' });
      });
      ctx.after(end - 100, () => { want = middle; });
      ctx.raf((now, dt) => { y += (want - y) * (1 - Math.exp(-dt / 105)); put(); });
    }
    ui.stay(end + K.read(g.line));

    /* The words go in the order they came, twice as fast, and the page is back. */
    function leave() {
      K.move(ctx, by, { opacity: 0 }, 160);
      words.forEach((w, i) => K.move(ctx, w, { opacity: 0 }, 110, 'linear', i * Math.min(38, 460 / words.length)));
      return K.move(ctx, veil, { opacity: 0 }, 420, 'io', 240);
    }
  }
});
