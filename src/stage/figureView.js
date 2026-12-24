import { App } from './app';
import { Fig } from './figure';
/* The moving figure on a canvas. It is the only drawn person in the app and it stands only on workout screens:
   it shows a move, and it is all that others see of you. One clock for all figures, so two people move on the same beat. */

let loading = null;
App.figReady = () => {
  loading ||= Promise.resolve(Fig.load(import.meta.env.BASE_URL + 'fig')).catch((e) => {
    loading = null;
    throw e;
  });
  return loading;
};

/** Dark side, middle and light side of the solid figure, from the theme. */
App.figureTones = () => {
  const c = App.T.colors;
  const dark = App.T.scheme === 'dark';
  return (
    App.T.figure || {
      dark: App.mix(c.ink, c.bg, dark ? 0.12 : 0.95),
      mid: App.mix(c.ink, c.bg, dark ? 0.5 : 0.6),
      light: App.mix(c.ink, c.bg, dark ? 0.98 : 0.16),
    }
  );
};

/** ctx.fig(canvas, { motion, style, t }) -> { set(options), stop() }. t = a number or a function that gives 0..1 of the loop. */
App.figure = (canvas, opts, ctx) => {
  let o = { motion: 'squat', style: 'solid', ...opts };
  const x = canvas.getContext('2d');
  const sharp = Math.min(o.max || 2, window.devicePixelRatio || 1);
  const tones = App.figureTones();
  const api = {
    stopped: false,
    set(more) {
      o = { ...o, ...more };
      api.draw(performance.now());
    },
    stop() {
      api.stopped = true;
    },
    draw() {},
  };
  App.figReady()
    .then(() => {
      if (!ctx.alive) return;
      api.draw = (ms) => {
        const w = Math.round((canvas.clientWidth || 200) * sharp);
        const h = Math.round((canvas.clientHeight || 260) * sharp);
        if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
        const part = o.t === undefined ? (ms / 1000 / Fig.duration(o.motion)) % 1 : typeof o.t === 'function' ? o.t(ms) : o.t;
        x.clearRect(0, 0, w, h);
        Fig.draw(x, o.style, o.motion, part, { ...tones, ground: true, ...o, t: undefined, w, h });
      };
      api.draw(0);
      if (App.reduced) return;
      let last = 0;
      ctx.raf((t) => {
        if (api.stopped) return false;
        if (t - last < 30) return true; // 30 pictures a second are enough for a person
        last = t;
        api.draw(t);
        return true;
      });
    })
    .catch((e) => App.fail('figure', e));
  return api;
};
