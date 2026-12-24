import { App } from '../../stage/app';
import './_kit';
/* Loading "Two walks": two people start in the middle. One walks a round to the left, one to the right.
   They meet in the middle again, like the sign for infinity, and there the app opens. */
(() => {
  const L = App.loadKit, P = '.v-load-steps', STEPS = 8;
  // one shoe print, about 11 wide and 30 long: sole and heel
  const SHOE = '<path d="M-.6-17C3.600-17.400 5.700-12.500 5.600-7.600 5.500-3.500 4 0 4 5.200c-2.500.9-5.600.9-8 0C-4 1-5.700-3-5.700-8-5.700-13-3.800-16.700-.6-17z"/><path d="M-4 7.600c2.500.8 5.500.8 7.900 0C4.300 12.500 3.400 17 0 17s-4.400-4.500-4-9.400z"/>';
  /** A point of the round: t 0..1, side -1 left or 1 right. Both rounds together are one lying 8. */
  const way = (t, side, w, h) => {
    const a = -Math.PI / 2 + t * Math.PI, c = Math.cos(a);
    return [side * w * c, h * Math.sin(a) * c * 2 * side];
  };
  // sand and a wet road. line = where the ground begins in the photo. It is put near the top, so every step is on the ground
  const FLOORS = [{ photo: 'liked53', line: 0.44, x: 0.3 }, { photo: 'liked14', line: 0.5, x: 0.5 }];
  let turn = Math.floor(Math.random() * 2);
  App.add('load', 'steps', {
    css: `${P} .floor{position:absolute;inset:0;overflow:hidden}${P} svg{position:absolute;inset:0;width:100%;height:100%}${P} .step{fill:#fff;opacity:0;transition:opacity 180ms}`,
    mount(ctx) {
      const { W, H, root } = ctx, floor = ctx.el('<div class="floor"></div>'), w = W * 0.37, h = Math.min(H * 0.2, W * 0.42), size = Math.max(1.6, Math.min(2.1, W / 215));
      floor.append(L.level(ctx, FLOORS[turn++ % FLOORS.length], H * 0.14));
      root.append(floor);
      const steps = [];
      for (const side of [-1, 1]) for (let i = 0; i < STEPS; i++) {
        const t = (i + 0.6) / (STEPS + 0.2), [x, y] = way(t, side, w, h), [x2, y2] = way(t + 0.01, side, w, h), angle = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI + 90, foot = i % 2 ? 1 : -1;
        steps.push(`<g class="step"><g transform="translate(${(W / 2 + x).toFixed(1)} ${(H / 2 + y).toFixed(1)}) rotate(${angle.toFixed(1)}) translate(${foot * 7 * size} 0) scale(${foot * size} ${size})">${SHOE}</g></g>`);
      }
      const svg = ctx.el(`<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${steps.join('')}</svg>`), prints = [...svg.children];
      floor.append(svg);
      L.run(ctx,
        [2100, (p) => {
          const now = p * (STEPS + 1);
          prints.forEach((g, n) => { const i = n % STEPS; g.style.opacity = i < now ? Math.max(0.28, 0.95 - Math.max(0, now - i - 5) * 0.12) : 0; });
        }],
        [650, (p) => {
          const r = L.io(p) * Math.hypot(W, H) * 0.6;
          floor.style.webkitMask = floor.style.mask = `radial-gradient(circle at 50% 50%,#0000 ${r}px,#000 ${r + 2}px)`;
        }]
      );
    },
  });
})();
