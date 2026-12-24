import { App } from '../../stage/app';
/* Click "Clicks shut": the button is two parts with a gap. Pressed, the left part slides into the right one and both are one piece. */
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
  const E = 38;                                         // room between the words for tongue, gap and slot

  function build(b) {
    const s = size(b);
    if (s.H < 46 || s.W < 120) return;
    const text = b.querySelector('.old').textContent;
    const back = b.querySelector('.fx-back');
    back.setAttribute('aria-hidden', 'true');
    back.innerHTML = `<i class="pl">${shape(b)}<span class="wd a"></span></i><i class="pr">${shape(b)}<span class="wd b"></span></i>`;
    const a = back.querySelector('.a'), z = back.querySelector('.b');
    // the gap stands at the space between two words that is nearest to 38% of the line
    let best = null;
    for (let i = text.indexOf(' '); i > 0; i = text.indexOf(' ', i + 1)) {
      a.textContent = text.slice(0, i); z.textContent = text.slice(i + 1);
      const m = { i, a: a.offsetWidth, b: z.offsetWidth };
      if (!best || Math.abs(m.a / (m.a + m.b) - .38) < Math.abs(best.a / (best.a + best.b) - .38)) best = m;
    }
    let seam, bx;
    if (best && best.a + best.b + E < s.W - (s.l + s.r) * .8) {
      a.textContent = text.slice(0, best.i); z.textContent = text.slice(best.i + 1);
      const left = s.cx - (best.a + best.b + E) / 2;
      seam = left + best.a + 14; bx = seam + 24;
      a.style.left = left + 'px';
    } else {                                            // no room: all words on the right part
      a.textContent = ''; z.textContent = text;
      seam = Math.max(26, Math.min(s.l * .9, s.x - 26)); bx = Math.max(seam + 24, s.x + 8);
    }
    z.style.left = bx + 'px';
    a.style.top = z.style.top = s.y + 'px';
    b.style.setProperty('--s', seam.toFixed(1) + 'px');
    b.style.setProperty('--m', s.cy.toFixed(1) + 'px');
    b.classList.add('set');
    b._seam = Math.max(0, Math.min(s.n, seam - (s.cx - s.n / 2)));
  }

  App.add('click', 'buckle', {
    css: `
.v-click-buckle{--po:var(--pop);--p2:color-mix(in srgb,var(--pop) 86%,var(--ink))}
.v-click-buckle.set::before{visibility:hidden}
.v-click-buckle.set .old{opacity:0}
.v-click-buckle.set .face .new{visibility:visible;opacity:0}
.v-click-buckle .sh.th-btn{position:absolute;inset:0;width:auto;min-height:0;padding:0}
.v-click-buckle .pl,.v-click-buckle .pr{position:absolute;inset:0;transition:transform 90ms var(--ans)}
.v-click-buckle .pl{clip-path:polygon(-9px -9px,calc(var(--s) - 6px) -9px,calc(var(--s) - 6px) calc(var(--m) - 11px),calc(var(--s) + 8px) calc(var(--m) - 8px),calc(var(--s) + 8px) calc(var(--m) + 8px),calc(var(--s) - 6px) calc(var(--m) + 11px),calc(var(--s) - 6px) calc(100% + 9px),-9px calc(100% + 9px))}
.v-click-buckle .pr{--pop:var(--p2);clip-path:polygon(calc(var(--s) + 6px) -9px,calc(100% + 9px) -9px,calc(100% + 9px) calc(100% + 9px),calc(var(--s) + 6px) calc(100% + 9px),calc(var(--s) + 6px) calc(var(--m) + 11px),calc(var(--s) + 20px) calc(var(--m) + 8px),calc(var(--s) + 20px) calc(var(--m) - 8px),calc(var(--s) + 6px) calc(var(--m) - 11px))}
.v-click-buckle .wd{position:absolute;white-space:nowrap;font-style:normal}
.v-click-buckle.down .pl{transform:translate(3px,2px)}
.v-click-buckle.down .pr{transform:translate(-3px,2px)}
.v-click-buckle[data-state="on"] .pl{transform:translate(5.8px,0)}
.v-click-buckle[data-state="on"] .pr{--pop:var(--po);transform:translate(-5.8px,0)}
.v-click-buckle[data-state="on"].down .pl{transform:translate(4px,2px)}
.v-click-buckle[data-state="on"].down .pr{transform:translate(-4px,2px)}
.v-click-buckle[data-state="on"] .wd{opacity:0}
.v-click-buckle.set[data-state="on"] .face .new{opacity:1}`,
    prepare: build,
    press(b) { b.classList.add('down'); },
    release(b) { b.classList.remove('down'); },
    commit(b, on, ctx) {
      b.classList.remove('down');
      if (!b.classList.contains('set')) return Promise.resolve();
      const k = ctx.T.tempo || 1, ms = (on ? 190 : 240) * k, hit = on ? ms * .72 : 60;
      const [pl, pr, a, z, neu] = ['.pl', '.pr', '.a', '.b', '.new'].map((c) => b.querySelector(c));
      const all = 'inset(-20% 0% -20% 0%)', w = neu.offsetWidth, m = b._seam;
      const shut = `inset(-20% ${w - m}px -20% ${m}px)`;
      const far = [{ transform: 'translate(3px,2px)' }, { transform: 'translate(5.8px,0)' }];
      const list = [
        ctx.anim(pl, on ? far : [{ transform: 'translate(5.8px,0)' }, { transform: 'none' }], { duration: ms, easing: on ? 'catch' : 'io' }),
        ctx.anim(pr, on ? [{ transform: 'translate(-3px,2px)' }, { transform: 'translate(-5.8px,0)' }] : [{ transform: 'translate(-5.8px,0)' }, { transform: 'none' }], { duration: ms, easing: on ? 'catch' : 'io' })
      ];
      if (on) {
        buzz(8);
        const o = { duration: 160, delay: hit, easing: 'ans' };
        list.push(ctx.anim(b, [{ translate: '0 0' }, { translate: '1.5px 0' }, { translate: '0 0' }], { duration: 90, delay: hit, easing: 'linear' }),
          ctx.anim(a, [{ opacity: 1, clipPath: all }, { opacity: 1, clipPath: 'inset(-20% 100% -20% 0%)' }], o),
          ctx.anim(z, [{ opacity: 1, clipPath: all }, { opacity: 1, clipPath: 'inset(-20% 0% -20% 100%)' }], o),
          ctx.anim(neu, [{ clipPath: shut }, { clipPath: all }], o));
      } else {
        const o = { duration: 160, delay: hit, easing: 'io' };
        list.push(ctx.anim(neu, [{ opacity: 1, clipPath: all }, { opacity: 1, clipPath: shut }], { duration: 100, easing: 'io' }),
          ctx.anim(a, [{ clipPath: 'inset(-20% 100% -20% 0%)' }, { clipPath: all }], o),
          ctx.anim(z, [{ clipPath: 'inset(-20% 0% -20% 100%)' }, { clipPath: all }], o));
      }
      return end(list);
    },
    clean(b) { b.classList.remove('set', 'down'); }
  });
})();
