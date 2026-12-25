import { App } from '../../stage/app';
import './_kit';
/* Loading "Laces": you look down at your own shoe. The lace runs through, is pulled tight and tied. One pull, the shoe opens, and the name is sewn onto its tongue. Then the app is there. */
(() => {
  const L = App.loadKit, P = '.v-load-laces', N = 6; // rows of eyelets
  App.add('load', 'laces', {
    css: `${P}{overflow:hidden}
${P} .tongue{position:absolute;inset:0;background:color-mix(in srgb,var(--bg) 62%,#000)}
${P} .tongue::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(255,255,255,.05) 0 2px,transparent 2px 9px)}
${P} .label{position:absolute;left:50%;top:50%;background:var(--bg);color:var(--ink);clip-path:polygon(0 5%,100% 0,100% 95%,0 100%)}
${P} .side{position:absolute;inset:0;filter:drop-shadow(0 0 16px rgba(0,0,0,.55));will-change:transform}
${P} .skin{position:absolute;inset:0;background:var(--ground)}
${P} .skin::after{content:'';position:absolute;inset:0;background:var(--sheen)}
${P} svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
${P} .hem{fill:none;stroke:color-mix(in srgb,var(--ink) 24%,var(--bg));stroke-width:3}
${P} .stitch{fill:none;stroke:color-mix(in srgb,var(--ink) 62%,var(--bg));stroke-width:2;stroke-dasharray:9 6;stroke-linecap:round}
${P} .lace path{fill:none;stroke-linecap:round;stroke-linejoin:round}
${P} .drop{stroke:#000;opacity:.42}${P} .rim{stroke:color-mix(in srgb,var(--ink) 48%,#000)}`,
    mount(ctx) {
      const { W, H, root } = ctx, M = W / 2, u = Math.min(W, H * .62), lace = u * .056;
      // the opening gets wider towards you. half(y) = from the middle to the edge of the leather when it is tied
      const top = H * .1, row = (H * .56) / (N - 1), y = (i) => top + row * i, half = (v) => u * (.035 + .055 * v / H), hole = (i) => half(y(i)) + u * .115, knot = y(N - 1) + row * .82;
      const tongue = ctx.el('<div class="tongue"></div>'); root.append(tongue);
      const wideName = Math.min(W * .74, H * .72), label = ctx.el('<div class="label"></div>'), name = L.title(ctx, wideName, `position:relative;transform:rotate(-1.4deg)`);
      label.append(name); tongue.append(label);
      const pad = wideName * .1; label.style.padding = `${pad * 1.1}px ${pad}px`; label.style.transform = 'translate(-50%,-50%)';
      const sides = [-1, 1].map((s) => {
        const e = (v, more = 0) => M + s * (half(v) + more), far = s < 0 ? -W : 2 * W;
        const line = (more) => `M${e(-9, more)} -9L${e(H + 9, more)} ${H + 9}`;
        const el = ctx.el(`<div class="side"><div class="skin" style="clip-path:polygon(${e(0)}px 0,${far}px 0,${far}px 100%,${e(H)}px 100%);--sheen:linear-gradient(${s < 0 ? 270 : 90}deg,transparent ${M}px,rgba(255,255,255,.13) ${M + u * .1}px,transparent ${M + u * .5}px)"></div>
<svg><path class="hem" d="${line(1.5)}"/><path class="stitch" d="${line(u * .03)}"/><path class="stitch" d="${line(u * .2)}"/>
${[...Array(N)].map((_, i) => `<g transform="translate(${M + s * hole(i)} ${y(i)})"><circle r="${lace * .98}" fill="rgba(0,0,0,.35)" cy="2"/><circle r="${lace * .92}" fill="url(#metal)"/><circle r="${lace * .6}" fill="#050505"/></g>`).join('')}</svg></div>`);
        root.append(el); return el;
      });
      // every piece of the lace is four lines on top of each other: its shadow, its dark edge, the lace, and the threads in it
      const piece = () => `<g class="p"><path class="drop" stroke-width="${lace}" transform="translate(0 ${lace * .28})"/><path class="rim" stroke-width="${lace}"/><path stroke="var(--ink)" stroke-width="${lace * .84}"/><path stroke="url(#threads)" stroke-width="${lace * .84}"/></g>`;
      const svg = ctx.el(`<svg class="lace"><defs><linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdfcf7"/><stop offset=".45" stop-color="#a9a69d"/><stop offset="1" stop-color="#55524b"/></linearGradient>
<pattern id="threads" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 1.5H6M0 4.5H6" stroke="var(--bg)" stroke-opacity=".3" stroke-width="1.1"/></pattern></defs>${piece().repeat(2 * N + 6)}</svg>`);
      root.append(svg);
      const all = [...svg.querySelectorAll('.p')].map((g) => [...g.children]);
      /** Piece k along d, drawn from a to b (0 to 1 of its length). */
      const put = (k, d, b = 1, a = 0) => { for (const p of all[k]) { p.setAttribute('d', d); p.setAttribute('pathLength', 1); p.style.visibility = b - a < .002 ? 'hidden' : ''; p.style.strokeDasharray = b >= 1 && a <= 0 ? '' : `${Math.max(0, b - a)} 2`; p.style.strokeDashoffset = -a; } };
      const S = N * 2 + 1; // 0 = the bar at the toe, then two for each row, two down to the knot, then the bow
      /** wide: how far the leather is still apart (px). loose: 1 = hanging, 0 = tight. to / from: how much of the lace is in or already out again. bow: 0 to 1. */
      const draw = ({ wide = 0, loose = 0, to = 1, from = 0, bow = 0 }) => {
        sides.forEach((el, i) => { el.style.transform = `translateX(${(i ? 1 : -1) * wide}px)`; });
        const x = (i, s) => M + s * (hole(i) + wide), sag = loose * row * .5, step = (k) => [L.part(to, k / (N + 1), (k + 1) / (N + 1)), L.part(from, k / (N + 1), (k + 1) / (N + 1))];
        put(0, `M${x(0, -1)} ${y(0)}Q${M} ${y(0) + sag} ${x(0, 1)} ${y(0)}`, ...step(0));
        for (let i = 0; i < N; i++) for (const n of [0, 1]) {
          const s = (i + n) % 2 ? 1 : -1, last = i === N - 1, x2 = last ? M : x(i + 1, -s), y2 = last ? knot : y(i + 1);
          put(1 + i * 2 + n, `M${x(i, s)} ${y(i)}C${M + s * u * .06} ${y(i) + row * .3 + sag} ${M - s * u * .06} ${y2 - row * .3 + sag} ${x2} ${y2}`, ...step(i + 1));
        }
        // the bow: two ends, two loops, the knot
        const k = u * bow, big = .55 + .45 * bow;
        for (const [n, s] of [[0, -1], [1, 1]]) {
          put(S + n, `M${M} ${knot}C${M + s * k * .04} ${knot + k * .12} ${M + s * k * .16} ${knot + k * .16} ${M + s * k * .2} ${knot + k * .34 * big}`, bow > .02 ? 1 : 0);
          put(S + 2 + n, `M${M} ${knot}C${M + s * k * .16} ${knot - k * .2} ${M + s * k * .46} ${knot - k * .13} ${M + s * k * .42} ${knot + k * .04}C${M + s * k * .39} ${knot + k * .15} ${M + s * k * .17} ${knot + k * .08} ${M} ${knot}`, bow > .02 ? 1 : 0);
        }
        put(S + 4, `M${M - lace * .3} ${knot - lace * .1}L${M + lace * .3} ${knot + lace * .1}`, bow > .02 ? 1 : 0);
      };
      const far = u * .13, gone = M + u * .4;
      L.run(ctx,
        [650, (p) => draw({ wide: far, loose: 1, to: L.io(p) })],
        [290, (p) => { const e = L.out(p); draw({ wide: far * (1 - e), loose: 1 - e }); }],
        [270, (p) => draw({ bow: L.out(p) })],
        [110, () => {}],
        [640, (p) => { const e = L.io(L.part(p, .3, 1)); draw({ wide: gone * e, bow: 1 - L.io(L.part(p, 0, .3)), from: 1 - Math.pow(1 - L.part(p, .22, .62), 2) }); }],
        [830, () => {}],
        [380, (p) => { tongue.style.transform = `translateY(${L.io(p) * 102}%)`; }]);
    }
  });
})();
