import { App } from '../../stage/app';
import '../finish/_kit';
import './_kit';
/* Landing "On the ground": you look down, the words are painted on the road like a road sign. The light follows your finger. */
(() => {
  const K = App.landKit, FK = App.finishKit, P = '.v-landing-lane';
  /* q = a straight piece of the ground in the photo (top left, top right, bottom right, bottom left) that carries the paint.
     pos = the photo point in the middle of the screen, wide = the same for a wide window. keep = how much paint stays where the ground is dark. */
  const GROUNDS = [
    { photo: 'det04', pos: [0.45, 0.5], zoom: 1, keep: 0.5, q: [[0.315, 0.085], [0.578, 0.085], [0.735, 0.61], [0.155, 0.61]] },
    { photo: 'ride03', pos: [0.47, 0.42], zoom: 1, keep: 0.6, dark: true, top: 'dark', q: [[0.215, 0.1], [0.725, 0.1], [0.765, 0.44], [0.165, 0.44]] },
    { photo: 'walk05', pos: [0.515, 0.5], zoom: 1, wide: { pos: [0.53, 0.58], zoom: 1.9 }, keep: 0.72, q: [[0.455, 0.42], [0.625, 0.455], [0.618, 0.72], [0.402, 0.69]] },
  ];
  /** A wide window shows less of the ground: keep only the part of the painted piece that you can see. */
  const seen = ([a, b, c, d], top, low) => {
    const on = (p, q, y) => { const k = Math.min(1, Math.max(0, (y - p[1]) / (q[1] - p[1]))); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
    return [on(a, d, top), on(b, c, top), on(c, b, low), on(d, a, low)];
  };

  App.add('landing', 'lane', {
    css: K.css(P, `
${P} .paint{position:absolute;left:0;top:0;margin:0;transform-origin:0 0;white-space:nowrap;text-align:center}
${P} .sun{position:absolute;left:0;top:0;width:260vw;height:260vh;margin:-130vh 0 0 -130vw;pointer-events:none;mix-blend-mode:soft-light;background:radial-gradient(closest-side,rgba(255,255,255,.75),rgba(255,255,255,0) 40%,rgba(0,0,0,.45) 85%)}`),
    mount(ctx) {
      const { W, H } = ctx, shown = App.kit.scene(ctx, 'landing', (s) => GROUNDS.some((g) => g.photo === s.photo)), g = GROUNDS.find((x) => x.photo === shown.photo);
      const page = K.page(ctx, { hint: 'Move the light', top: g.top, line: K.sub() });
      const live = ctx.live(page.pic, { photo: g.photo, pos: g.pos, zoom: g.zoom, ...(ctx.device === 'laptop' && g.wide) });
      page.seenOn(live);
      const layer = FK.paper({ ctx, s: g }, live, g.keep), ground = FK.onto(1, 1, seen(g.q.map(layer.at), layer.y(H * 0.09), layer.y(H * 0.74)));
      const words = K.line([['Start here,\n{me}', 'Start\nhere'], ['{me},\nthis way', 'This\nway'], ['Shoes on,\n{me}?', 'Shoes\non?']]).split('\n');
      const paint = ctx.el('<div style="position:absolute;inset:0"></div>');
      layer.wrap.append(paint);
      words.forEach((text, i) => {
        const p = ctx.el('<p class="d paint"></p>'), size = App.kit.big(ctx, p, text, 320, 900, 1), h = size.size * 0.8;
        const from = i / words.length + 0.02, to = (i + 1) / words.length - 0.02;
        p.style.color = g.dark ? page.t.dim : page.t.lit;
        p.style.lineHeight = p.style.height = h + 'px';
        paint.append(p);
        p.style.transform = FK.onto(size.width, h, [ground.at(0, from), ground.at(1, from), ground.at(1, to), ground.at(0, to)]).css;
      });
      // the paint comes on like from a roller, from your feet upwards
      live.ready.then(() => FK.run(ctx, 1300, (p) => { paint.style.clipPath = FK.brush(FK.io(p), 'up', 1); }));

      // only the light moves, never the photo
      const sun = ctx.el('<i class="sun"></i>'), at = { x: W * 0.6, y: H * 0.3 }, goal = { ...at };
      page.pic.append(sun);
      ctx.raf((t, dt) => {
        const k = 1 - Math.exp(-dt / 260);
        at.x += (goal.x - at.x) * k;
        at.y += (goal.y - at.y) * k;
        sun.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px)`;
      });
      ctx.on(page.me, 'pointermove', (e) => Object.assign(goal, { x: e.clientX, y: e.clientY }), { passive: true });
      ctx.on(page.me, 'pointerdown', (e) => { Object.assign(goal, { x: e.clientX, y: e.clientY }); page.me.classList.add('used'); });
    },
  });
})();
