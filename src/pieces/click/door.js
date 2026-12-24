import { App } from '../../stage/app';
/* Click "The door opens": the button is a door with its hinge on the left. Behind it is the real evening, with friends walking. It stays open. */
(function () {
  // helpers, the same text in every click version (so one file is enough)
  /** Places in the button in px. Layout numbers, so a moving page does not change them. */
  const size = (b) => {
    const f = b.querySelector('.face'), o = b.querySelector('.old'), n = b.querySelector('.new'), c = getComputedStyle(b);
    const s = { W: b.offsetWidth, H: b.offsetHeight, x: f.offsetLeft + o.offsetLeft, y: f.offsetTop + o.offsetTop, w: o.offsetWidth, h: o.offsetHeight, n: n.offsetWidth, l: parseFloat(c.paddingLeft) || 0, r: parseFloat(c.paddingRight) || 0 };
    s.cx = s.x + s.w / 2;                               // middle of the words
    s.cy = s.y + s.h / 2;
    return s;
  };
  /** The theme's button shape as a loose piece. Its colour is --pop: give the piece another --pop to paint it. */
  const shape = (b, cls, css) => `<i class="th-btn sh${b.classList.contains('small') ? ' small' : ''} ${cls || ''}" style="${css || ''}"></i>`;
  const end = (list) => Promise.all(list.map((a) => a.finished.catch(() => {})));
  const buzz = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* no motor */ } };
  /** How light a theme colour is, 0..1. */
  const lum = (hex) => [.2126, .7152, .0722].reduce((s, f, i) => s + f * Math.pow(parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255, 2.2), 0);
  const COL = ['pop', 'popInk', 'ink', 'bg', 'bg2', 'alt', 'altInk'];
  const lightest = (T) => COL.map((k) => T[k]).sort((a, b) => lum(b) - lum(a))[0];
  const darkest = (T) => COL.map((k) => T[k]).sort((a, b) => lum(a) - lum(b))[0];
  /** Full address: an address inside a css variable must not depend on the css file. */
  const url = (ctx, name, kind) => `url("${new URL(ctx.img(name, kind || 'full'), document.baseURI).href}")`;
  const OPEN = 52;                                      // degrees the door stays open

  function build(b, ctx) {
    const s = size(b);
    if (s.W < 120) return;
    const back = b.querySelector('.fx-back'), front = b.querySelector('.fx-front');
    // the picture is a piece in the button's shape: the photo is its "colour"
    back.innerHTML = shape(b, 'ph', `--pop:${url(ctx, 'liked75').replace(/"/g, "'")} 0% 33%/170% auto no-repeat var(--dark)`) + shape(b, 'sd');
    front.innerHTML = `<i class="dr">${shape(b)}${shape(b, 'in')}<span class="wd" style="left:${s.x}px;top:${s.y}px"></span></i>`;
    front.querySelector('.wd').textContent = b.querySelector('.old').textContent;
    back.setAttribute('aria-hidden', 'true');
    front.setAttribute('aria-hidden', 'true');
    front.style.perspective = 2 * s.W + 'px';
    const room = s.W * .54 - 10, small = Math.min(1, room / (s.n || 1));   // the words stand in the open part
    const mid = ctx.T.id === 'stencil' ? (s.W * 1.45 - 68) / 2 : s.W * .715;   // not across the gap of the stencil shape
    b.style.setProperty('--nx', (mid - s.cx).toFixed(1) + 'px');
    b.style.setProperty('--ns', small.toFixed(3));
    b.style.setProperty('--dark', darkest(ctx.T));
    b.style.setProperty('--light', lightest(ctx.T));
    b.classList.add('set');
  }

  App.add('click', 'door', {
    css: `
.v-click-door.set::before{visibility:hidden}
.v-click-door .sh.th-btn{position:absolute;inset:0;width:auto;min-height:0;padding:0}
.v-click-door .fx-back{opacity:0}
.v-click-door .sd{--pop:linear-gradient(90deg,rgba(0,0,0,.35) 34%,rgba(0,0,0,.06) 46%,rgba(0,0,0,.58) 60%)}
.v-click-door .fx-front{perspective-origin:0 50%}
.v-click-door .dr{position:absolute;inset:0;transform-origin:0 50%;transition:transform 90ms var(--ans)}
.v-click-door .in{--pop:linear-gradient(90deg,rgba(0,0,0,0) 20%,rgba(0,0,0,.5));opacity:0;transition:opacity 90ms}
.v-click-door .wd{position:absolute;white-space:nowrap;font-style:normal}
.v-click-door.set .old{opacity:0}
.v-click-door.set .face .new{visibility:visible;opacity:0;color:var(--light);transform:translateX(var(--nx)) scale(var(--ns))}
.v-click-door.down .fx-back,.v-click-door[data-state="on"] .fx-back,.v-click-door.set[data-state="on"] .face .new{opacity:1}
.v-click-door.down .dr{transform:rotateY(6deg)}
.v-click-door.down .in{opacity:.25}
.v-click-door[data-state="on"] .dr{transform:rotateY(${OPEN}deg)}
.v-click-door[data-state="on"].down .dr{transform:rotateY(${OPEN - 7}deg)}
.v-click-door[data-state="on"] .in{opacity:1}`,
    prepare: build,
    press(b) { b.classList.add('down'); },
    release(b) { b.classList.remove('down'); },
    commit(b, on, ctx) {
      b.classList.remove('down');
      const dr = b.querySelector('.dr');
      if (!dr) return Promise.resolve();
      const k = ctx.T.tempo || 1, back = b.querySelector('.fx-back'), shade = b.querySelector('.in'), neu = b.querySelector('.new');
      if (!on) return end([
        ctx.anim(dr, [{ transform: `rotateY(${OPEN}deg)` }, { transform: 'rotateY(0deg)' }], { duration: 260, easing: 'io2' }),
        ctx.anim(shade, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'io2' }),
        ctx.anim(back, [{ opacity: 1 }, { opacity: 1 }], { duration: 250, easing: 'linear' }),
        ctx.anim(neu, [{ opacity: 1 }, { opacity: 1 }], { duration: 200, easing: 'linear' })]);
      buzz(8);
      const main = ctx.anim(shade, [{ opacity: .25 }, { opacity: 1 }], { duration: 300 * k, easing: 'io2' });
      ctx.anim(dr, [{ transform: 'rotateY(6deg)', easing: App.EASE.io2 }, { transform: `rotateY(${OPEN + 13}deg)`, offset: .44, easing: App.EASE.io }, { transform: `rotateY(${OPEN}deg)` }],
        { duration: 700 * k, easing: 'linear' });       // it opens wide, comes back a little and stays: it may take longer
      return end([main]);
    },
    clean(b) { b.classList.remove('set', 'down'); }
  });
})();
