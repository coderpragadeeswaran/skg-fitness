import { App } from '../../stage/app';
import './_kit';
/* Loading "Wipe it": a hand wipes the wet window. Somebody is out there already, and the name of the app stands there. Then the app opens. */
(() => {
  const L = App.loadKit, P = '.v-load-fog';
  const OUT = App.plan.loading.filter((p) => !['dune1', 'liked05', 'liked53'].includes(p));
  let turn = Math.floor(Math.random() * OUT.length);
  App.add('load', 'fog', {
    css: `${P} canvas{position:absolute;inset:0;width:100%;height:100%}`,
    mount(ctx) {
      const { W, H, root } = ctx;
      const name = OUT[turn++ % OUT.length], f = App.photos[name].focus, view = L.photo(ctx, name, f[0] * 100 + '%', f[1] * 100 + '%'); root.append(view);
      const wideName = Math.min(W - 40, H * .8), low = ctx.el('<div style="position:absolute;inset:0;background:linear-gradient(transparent 30%,rgba(0,0,0,.8) 82%)"></div>'); root.append(low);
      const title = L.title(ctx, wideName, `left:${Math.max(20, W * .034)}px;bottom:${H * .075}px;color:${App.kit.tones(ctx).lit}`);
      const c = ctx.el('<canvas></canvas>'), x = c.getContext('2d'), q = Math.min(1.5, devicePixelRatio || 1); c.width = W * q; c.height = H * q; root.append(c); x.scale(q, q);
      const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#dfe5e6'); g.addColorStop(.5, '#c9d2d4'); g.addColorStop(1, '#b4bfc2'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * .35})`; x.beginPath(); x.arc(Math.random() * W, Math.random() * H, Math.random() * 2.4, 0, 7); x.fill(); }
      x.globalCompositeOperation = 'destination-out'; x.lineCap = x.lineJoin = 'round'; const wide = Math.max(W, H) * .17; let last = [-wide, H * .1];
      const at = (p) => { const n = 5, r = p * n, i = Math.floor(r), f = L.io(r - i), l = i % 2 ? 1 - f : f; return [W * (-.05 + 1.1 * l), H * (.06 + .92 * p) + Math.sin(l * Math.PI) * -H * .05]; };
      // the hand waits for the photo, or it would wipe onto nothing
      Promise.race([view.decode().catch(() => {}), new Promise((ok) => setTimeout(ok, 2500))]).then(() => ctx.alive && L.run(ctx, [200, () => {}], [1250, (p) => { const a = at(Math.min(.9999, p)); for (const [w, o] of [[wide * 1.5, .25], [wide * 1.15, .5], [wide * .9, 1]]) { x.strokeStyle = `rgba(0,0,0,${o})`; x.lineWidth = w; x.beginPath(); x.moveTo(...last); x.lineTo(...a); x.stroke(); } last = a; }], [150, (p) => { c.style.opacity = 1 - p; }], [950, () => {}], [420, (p) => { const e = L.io(p); view.style.opacity = low.style.opacity = title.style.opacity = 1 - e; view.style.transform = `scale(${1 + e * .12})`; }]));
    }
  });
})();
