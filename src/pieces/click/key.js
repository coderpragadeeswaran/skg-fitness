import { App } from '../../stage/app';
/* Click "Stays down": a matt key that stands 7 px above its base. It goes down, comes up a little and catches. It stays lower than the rest of the page. */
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

  function build(b, ctx) {
    const s = size(b), T = ctx.T;
    if (s.H < 40) return;
    const deep = lum(T.pop) < .025;                     // a nearly black button gets a lighter side
    b.style.setProperty('--side', App.mix(T.pop, deep ? T.popInk : darkest(T), deep ? .72 : .6));
    b.style.setProperty('--dim', App.mix(T.pop, darkest(T), .74));
    b.style.setProperty('--lift', App.mix(T.pop, lightest(T), .82));
    const back = b.querySelector('.fx-back');
    back.innerHTML = `${shape(b, 'wl')}${shape(b, 'bs')}<i class="ky">${shape(b, 'ed')}${shape(b, 'tp')}</i>`;
    back.setAttribute('aria-hidden', 'true');
    b.classList.add('set');
  }

  App.add('click', 'key', {
    css: `
.v-click-key.set::before{visibility:hidden}
.v-click-key .sh.th-btn{position:absolute;inset:0;width:auto;min-height:0;padding:0}
.v-click-key .wl{--pop:color-mix(in srgb,var(--ink) 30%,transparent);opacity:0}
.v-click-key .sh.bs{--pop:var(--side);inset:7px 0 0}
.v-click-key .ky{position:absolute;inset:0 0 7px;transition:transform 80ms var(--ans)}
.v-click-key .ed{--pop:var(--lift)}
.v-click-key .sh.tp{inset:1.5px 0 0}
.v-click-key.set .face{transform:translateY(-3.5px);transition:transform 80ms var(--ans)}
.v-click-key.down .ky{transform:translateY(7px)}
.v-click-key.set.down .face{transform:translateY(3.5px)}
.v-click-key[data-state="on"] .ky{transform:translateY(4px)}
.v-click-key.set[data-state="on"] .face{transform:translateY(.5px)}
.v-click-key[data-state="on"].down .ky{transform:translateY(7px)}
.v-click-key.set[data-state="on"].down .face{transform:translateY(3.5px)}
.v-click-key[data-state="on"] .ed{--pop:var(--dim)}
.v-click-key[data-state="on"] .sh.tp{inset:2px 0 0}
.v-click-key.down .wl,.v-click-key[data-state="on"] .wl{opacity:1}`,
    prepare: build,
    press(b) { b.classList.add('down'); },
    release(b) { b.classList.remove('down'); },
    commit(b, on, ctx) {                                // the words change at the lowest point
      b.classList.remove('down');
      const ky = b.querySelector('.ky'), f = b.querySelector('.face');
      if (!ky) return Promise.resolve();
      const y = (list, off) => list.map((v) => ({ transform: `translateY(${v - off}px)` }));
      buzz(8);
      const o = on ? { duration: 130, easing: 'catch' } : { duration: 200, easing: 'out' };
      const way = on ? [7, 7, 4] : [7, 0];
      return end([ctx.anim(ky, y(way, 0), o), ctx.anim(f, y(way, 3.5), o)]);
    },
    clean(b) { b.classList.remove('set', 'down'); }
  });
})();
