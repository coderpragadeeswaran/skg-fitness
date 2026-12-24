import { App } from '../../stage/app';
import './_kit';
/* Under the door: your page is the door. It lifts a little, light falls on the floor, somebody walks by outside,
   and a folded paper comes in. It opens in your hand. Nobody is seen. */

App.add('greats', 'underdoor', {
  css: App.greatKit.css('underdoor') + `
.v-greats-underdoor .night{background:linear-gradient(rgb(0 0 0/.74),rgb(0 0 0/.5))}
.v-greats-underdoor .floor{position:absolute;left:0;right:0;bottom:0;overflow:hidden;background:linear-gradient(rgb(0 0 0/.62),rgb(0 0 0/.8)),var(--ground)}
.v-greats-underdoor .slit{position:absolute;left:0;right:0;top:0;height:5px;background:var(--lite)}
.v-greats-underdoor .spill{position:absolute;left:0;right:0;top:0;height:78%;background:linear-gradient(color-mix(in srgb,var(--lite) 78%,transparent),color-mix(in srgb,var(--lite) 30%,transparent) 16%,color-mix(in srgb,var(--lite) 9%,transparent) 55%,transparent)}
.v-greats-underdoor .foot{position:absolute;top:0;height:100%;width:120px;background:linear-gradient(90deg,rgb(0 0 0/0),rgb(0 0 0/.82) 38% 62%,rgb(0 0 0/0))}
.v-greats-underdoor .lane{perspective:1100px}
.v-greats-underdoor .letter{position:absolute;left:50%;transform-style:preserve-3d;color:var(--deep)}
.v-greats-underdoor .fold{position:absolute;left:0;width:100%;transform-style:preserve-3d}
.v-greats-underdoor .face{position:absolute;inset:0;overflow:hidden;-webkit-backface-visibility:hidden;backface-visibility:hidden;background:color-mix(in srgb,var(--lite) 95%,rgb(0 0 0))}
.v-greats-underdoor .back{transform:rotateX(180deg);background:linear-gradient(rgb(0 0 0/.13),rgb(0 0 0/.05)),color-mix(in srgb,var(--lite) 95%,rgb(0 0 0))}
.v-greats-underdoor .tone{position:absolute;inset:0}
.v-greats-underdoor .sheet1{position:absolute;left:0;width:100%}
.v-greats-underdoor .text{position:absolute;left:30px;right:26px}
.v-greats-underdoor .under{position:absolute;left:-7%;right:-7%;top:-6%;bottom:-12%;background:radial-gradient(closest-side,rgb(0 0 0/.62),rgb(0 0 0/0))}
.v-greats-underdoor .by{margin-top:18px}
.v-greats-underdoor .x{color:var(--lite)}
`,
  mount(ctx) {
    const K = App.greatKit, g = ctx.great, W = ctx.W, H = ctx.H, phone = ctx.device === 'phone';
    const pg = K.home(), lift = Math.round(Math.max(170, Math.min(250, H * .29)));
    const page = `<div class="sheet1"><div class="text"><p class="q d"></p>${K.by(g)}</div></div>`;
    const faces = (tone) => `<div class="face"><i class="tone" style="background:linear-gradient(${tone})"></i>${page}</div>`;
    const ui = K.open(ctx, `<div class="fill night"></div>
      <div class="floor" style="height:${lift}px"><i class="spill"></i><i class="foot"></i><i class="foot"></i><i class="slit"></i></div>
      <div class="fill lane"><div class="letter"><i class="under"></i>
        <div class="fold mid">${faces('rgb(0 0 0/.09),rgb(0 0 0/0) 22%,rgb(0 0 0/.06)')}</div>
        <div class="fold end">${faces('rgb(0 0 0/.1),rgb(0 0 0/.02) 30%,rgb(255 255 255/.2)')}<div class="face back"></div></div>
        <div class="fold top">${faces('rgb(255 255 255/.22),rgb(0 0 0/0) 60%,rgb(0 0 0/.07)')}<div class="face back"></div></div>
      </div></div>`, leave);
    const letter = ui.$('.letter'), lane = ui.$('.lane'), floor = ui.$('.floor'), night = ui.$('.night'), under = ui.$('.under');
    const [mid, end, topFold] = [ui.$('.mid'), ui.$('.end'), ui.$('.top')];

    // the letter: one text on three folds
    const w = phone ? Math.min(W - 40, 350) : 480, qs = ui.all('.q'), texts = ui.all('.text');
    letter.style.width = w + 'px';
    letter.style.marginLeft = -w / 2 + 'px';
    qs.forEach((q) => K.words(q, g.line, w - 56, H * .4, g.line.length < 20 ? (phone ? 44 : 56) : (phone ? 27 : 34)));
    const tall = Math.round(Math.max(w * .72, (texts[0].offsetHeight || 200) + 78)), third = Math.ceil(tall / 3), full = third * 3;
    letter.style.height = full + 'px';
    [[topFold, 0], [mid, 1], [end, 2]].forEach(([f, i]) => {
      f.style.height = third + .5 + 'px';
      f.style.top = i * third + 'px';
      const s = f.querySelector('.sheet1');
      s.style.height = full + 'px';
      s.style.top = -i * third + 'px';
      if (i) f.querySelector('.face').setAttribute('aria-hidden', 'true');   // read it once, see it on three folds
    });
    texts.forEach((t) => { t.style.top = Math.round((full - (texts[0].offsetHeight || 200)) / 2) + 'px'; });
    topFold.style.transformOrigin = '50% 100%';
    end.style.transformOrigin = '50% 0';

    // places: behind the door, on the floor, in the hand
    const hand = Math.round(Math.max(18, H * .43 - full / 2));
    letter.style.top = hand + 'px';
    const down = H - lift * .56 - (hand + full / 2), door = H - lift - third * .5 - (hand + full / 2);
    const lying = (y, x, turn) => `translate3d(${x}px,${y}px,0) rotateX(64deg) rotateZ(${turn}deg) scale(.8)`;
    const inHand = 'translate3d(0,0,0) rotateX(0deg) rotateZ(-1.1deg) scale(1)';
    letter.style.transform = inHand;
    lane.style.clipPath = ctx.reduced ? 'none' : `inset(${H - lift + 4}px 0 0 0)`;           // it can only come from under the door

    const T = { door: 720, walk: 380, slide: 900, up: 1720, fold: 2050 };
    K.move(ctx, pg, [{ transform: 'none' }, { transform: `translateY(${-lift}px)` }], T.door);
    K.move(ctx, floor, [{ transform: `translateY(${lift}px)` }, { transform: 'none' }], T.door);
    K.move(ctx, night, [{ opacity: 0 }, { opacity: 1 }], T.door);
    ui.all('.foot').forEach((f, i) => K.move(ctx, f, [{ transform: `translateX(${-140 - i * 130}px)` }, { transform: `translateX(${W + 260 - i * 130}px)` }], 1500, 'linear', T.walk + i * 60));
    K.move(ctx, letter, [{ transform: lying(door, 46, 15), easing: App.EASE.out }, { transform: lying(down, 0, -6), offset: .5, easing: App.EASE.io }, { transform: inHand }], 1640, 'linear', T.slide);
    if (!ctx.reduced) ctx.after(T.up, () => { if (!ui.gone) lane.style.clipPath = 'none'; });
    K.move(ctx, topFold, [{ transform: 'rotateX(-179.4deg)' }, { transform: 'rotateX(0deg)' }], 520, 'io', T.fold);
    K.move(ctx, end, [{ transform: 'rotateX(179deg)' }, { transform: 'rotateX(0deg)' }], 520, 'io', T.fold + 210);
    K.move(ctx, under, [{ opacity: .4, transform: 'scaleY(.34)' }, { opacity: 1, transform: 'none' }], 600, 'io', T.fold + 80);
    ui.stay(T.fold + 750 + K.read(g.line));

    /* The paper folds and goes back under the door, the door comes down on the light. */
    function leave() {
      const open = lane.style.clipPath === 'none', t = open ? 380 : 0;
      K.move(ctx, end, { transform: 'rotateX(179deg)' }, 240);
      K.move(ctx, topFold, { transform: 'rotateX(-179.4deg)' }, 240, 'io', 70);
      K.move(ctx, under, { opacity: 0 }, 260);
      if (open) K.move(ctx, letter, { transform: lying(down, 0, -4) }, 360, 'io', 120);
      ctx.after(open ? 490 : 0, () => { lane.style.clipPath = `inset(${H - lift + 4}px 0 0 0)`; K.move(ctx, letter, { transform: lying(door - 30, 20, 8) }, 330, 'drop'); });
      K.move(ctx, night, { opacity: 0 }, 420, 'io', t + 400);
      K.move(ctx, floor, { transform: `translateY(${lift}px)` }, 460, 'io', t + 360);
      return K.move(ctx, pg, { transform: 'none' }, 460, 'io', t + 360);
    }
  }
});
