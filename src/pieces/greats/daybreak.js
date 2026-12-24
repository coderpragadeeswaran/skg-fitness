import { App } from '../../stage/app';
import './_kit';
/* Light on the wall: the room goes dark, then the morning sun comes through a window and carries the sentence over your wall.
   Only in the light can it be read. Move your hand and the light follows. */

App.add('greats', 'daybreak', {
  css: App.greatKit.css('daybreak') + `
.v-greats-daybreak{touch-action:none}
.v-greats-daybreak .in{color:var(--lite)}
.v-greats-daybreak .wall{background:linear-gradient(rgb(0 0 0/.66),rgb(0 0 0/.5)),var(--ground)}
.v-greats-daybreak .sun{position:absolute;left:0;top:0;overflow:hidden;will-change:transform;-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat}
.v-greats-daybreak .lit{position:absolute;left:0;top:0;will-change:transform;color:var(--deep);background:linear-gradient(color-mix(in srgb,var(--lite) 90%,transparent),color-mix(in srgb,var(--lite) 82%,transparent)),var(--ground)}
.v-greats-daybreak .leaf{position:absolute;left:47%;top:-22%;width:84%;height:112%;opacity:.15;transform-origin:88% 0;background:center/100% 100% no-repeat}
.v-greats-daybreak .q{position:absolute}
.v-greats-daybreak .faint{opacity:.13}
.v-greats-daybreak .by{position:absolute;left:28px;right:104px;bottom:calc(20px + env(safe-area-inset-bottom))}
`,
  mount(ctx) {
    const K = App.greatKit, g = ctx.great, W = ctx.W, H = ctx.H, phone = ctx.device === 'phone';
    const left = phone ? 36 : Math.round(W * .27), w = phone ? W - 72 : Math.min(700, W * .5);
    const ui = K.open(ctx, `<div class="fill wall"></div><p class="q d faint" aria-hidden="true"></p>
      <div class="sun"><div class="lit" style="width:${W}px;height:${H}px"><p class="q d"></p></div><i class="leaf"></i></div>${K.by(g)}`, leave);
    const [faint, q] = ui.all('.q'), sun = ui.$('.sun'), lit = ui.$('.lit'), leaf = ui.$('.leaf'), wall = ui.$('.wall'), by = ui.$('.by');
    const room = H - (phone ? 250 : 220);
    q.style.cssText = `left:${left}px;width:${w}px`;
    K.words(q, g.line, w, room, g.line.length < 20 ? (phone ? 48 : 70) : (phone ? 32 : 44));
    const high = q.offsetHeight || 160, top = Math.round(Math.max(64, H * .42 - high / 2));
    q.style.top = top + 'px';
    faint.innerHTML = q.innerHTML;
    faint.style.cssText = q.style.cssText;

    // the light: a window with six panes, seen slanted on the wall, soft at the edges
    const lean = 46, drop = 34, pw = w + 168, ph = high + 168, sx = left - 82, sy = top - 84;
    const point = (u, v) => `${(22 + u * (pw - 44 - lean) + v * lean).toFixed(1)},${(20 + v * (ph - 40 - drop) + u * drop).toFixed(1)}`;
    const pane = (a, b, c, d) => `<polygon points="${point(a, c)} ${point(b, c)} ${point(b, d)} ${point(a, d)}"/>`;
    const rows = ph > 330 ? 3 : 2, bar = 4.5 / pw, bay = 4.5 / ph;
    let panes = '';
    for (let r = 0; r < rows; r++) for (let c = 0; c < 2; c++) panes += pane(c / 2 + (c ? bar : 0), (c + 1) / 2 - (c ? 0 : bar), r / rows + (r ? bay : 0), (r + 1) / rows - (r < rows - 1 ? bay : 0));
    const svg = (vw, vh, inner) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(vw)}" height="${Math.round(vh)}" viewBox="0 0 ${Math.round(vw)} ${Math.round(vh)}">${inner}</svg>`)}")`;
    const mask = svg(pw, ph, `<filter id="s" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3.2"/></filter><g fill="white" filter="url(#s)"><g opacity=".5">${pane(0, 1, 0, 1)}</g>${panes}</g>`);
    sun.style.width = pw + 'px';
    sun.style.height = ph + 'px';
    sun.style.webkitMaskImage = mask;
    sun.style.maskImage = mask;
    // the shadow of a branch in front of the window
    const leaves = [[60, 22, 42], [82, 40, 74], [47, 43, 14], [66, 62, 58], [35, 60, 2], [50, 80, 40], [86, 66, 82], [28, 80, 24], [72, 86, 66], [70, 6, 20]]
      .map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="4.4" transform="rotate(${a} ${x} ${y})"/>`).join('');
    leaf.style.backgroundImage = svg(110, 100, `<filter id="b"><feGaussianBlur stdDeviation="2.5"/></filter><g filter="url(#b)"><path d="M100 0Q72 40 20 92" stroke="black" stroke-width="1.6" fill="none"/>${leaves}</g>`);
    if (!ctx.reduced) ctx.anim(leaf, [{ transform: 'rotate(-1.6deg)' }, { transform: 'rotate(2.2deg)' }], { duration: 3900, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });

    K.move(ctx, wall, [{ opacity: 0 }, { opacity: 1 }], 480);
    K.move(ctx, faint, [{ opacity: 0 }, { opacity: .13 }], 500, 'io', 300);
    K.move(ctx, by, [{ opacity: 0 }, { opacity: 1 }], 420, 'io', 2300);

    // the sun walks, the hand may push it a little
    const io = (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
    let t0 = 0, hand = [0, 0], pushed = [0, 0], from = null, out = 0;
    const put = (x, y) => {
      sun.style.transform = `translate(${(sx + x).toFixed(1)}px,${(sy + y).toFixed(1)}px)`;
      lit.style.transform = `translate(${(-sx - x).toFixed(1)}px,${(-sy - y).toFixed(1)}px)`;
    };
    put(ctx.reduced ? 0 : -W * 2, 0);
    if (!ctx.reduced) ctx.raf((t, dt) => {
      if (!t0) t0 = t;
      const age = t - t0, p = io(Math.max(0, Math.min(1, (age - 330) / 1950))), k = 1 - Math.exp(-dt / 160);
      hand = hand.map((v, i) => v + (pushed[i] - v) * k);
      const slow = Math.max(0, age - 2000) / 1000, q2 = out ? Math.pow(Math.min(1, (t - out) / 700), 2) : 0;
      put((p - 1) * (pw + sx + 40) + Math.min(22, slow * 2.6) - 8 * p + hand[0] + q2 * (W - sx + 60), (p - 1) * H * .3 + Math.min(12, slow * 1.3) - 5 * p + hand[1] + q2 * H * .22);
    });
    ctx.on(ctx.root, 'pointerdown', (e) => { from = [e.clientX - hand[0], e.clientY - hand[1]]; });
    ctx.on(ctx.root, 'pointermove', (e) => {
      if (from) pushed = [e.clientX - from[0], e.clientY - from[1]];
      else if (e.pointerType === 'mouse') pushed = [(e.clientX / W - .5) * 44, (e.clientY / H - .5) * 30];
    });
    for (const type of ['pointerup', 'pointercancel']) ctx.on(ctx.root, type, () => { from = null; pushed = [0, 0]; });
    ui.stay(2300 + K.read(g.line));

    /* The light walks on, out of the room, and it is day on your page again. */
    function leave() {
      out = performance.now();
      K.move(ctx, faint, { opacity: 0 }, 300);
      K.move(ctx, by, { opacity: 0 }, 300);
      return K.move(ctx, wall, { opacity: 0 }, 480, 'io', 330);
    }
  }
});
