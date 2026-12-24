/* The stage: a small drawing kit for the big photo screens (landing, exercise, finish, wall, words of the greats).

   React owns the app: pages, data, settings, the workout. A photo screen is a "piece": one file in src/pieces/<kind>/<id>.js
   that calls App.add(kind, id, { css, mount(ctx) }). <Piece> in src/ui/Piece.tsx mounts it into a div and cleans up after it.
   ctx gives a piece everything it needs (size, theme, photos, words, buttons, animation frames), and everything
   that was started through ctx stops by itself when the piece leaves the screen. */

const html = document.documentElement;
const BASE = import.meta.env.BASE_URL;

export const App = {
  W: 390, // size of the screen, set by measure()
  H: 780,
  device: 'phone', // the app is always a phone screen (see LaptopFrame.tsx)
  me: '', // the name of the user, '' until we know it
  T: null, // the theme in use
  joined: false,
  state: { click: 'slug', type: 'stencil' },
  data: {}, // people, posts, moves, what was just done. Filled by src/app/bridge.ts
  versions: {},
};

// ---------------------------------------------------------------- small tools
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
Object.defineProperty(App, 'reduced', { get: () => calm.matches });

App.EASE = {
  ans: 'cubic-bezier(.2,.8,.2,1)', // the answer to a finger
  io: 'cubic-bezier(.65,0,.35,1)', // things that travel
  io2: 'cubic-bezier(.76,0,.24,1)', // heavy things
  drop: 'cubic-bezier(.55,0,1,.6)', // things that fall or leave
  out: 'cubic-bezier(.16,1,.3,1)', // things that arrive and settle
};
const ease = (name) => {
  const key = String(name || 'io').replace(/^var\(--([\w-]+)\)$/, '$1');
  return key === 'ease' ? App.T.move.ease : App.EASE[key] || key;
};

App.fail = (who, error) => {
  if (error && error.name === 'AbortError') return; // an animation that was stopped on purpose
  console.error(who, error);
};

/** One animation loop for everybody. A function that returns false is finished. */
const loop = {
  jobs: new Set(),
  id: 0,
  last: 0,
  tick(t) {
    loop.id = 0;
    const dt = Math.min(50, loop.last ? t - loop.last : 16);
    loop.last = t;
    for (const job of loop.jobs) {
      try {
        if (job.fn(t, dt) === false) loop.jobs.delete(job);
      } catch (e) {
        loop.jobs.delete(job);
        App.fail(job.who, e);
      }
    }
    loop.go();
  },
  go() {
    if (!loop.id && loop.jobs.size) loop.id = requestAnimationFrame(loop.tick);
    else if (!loop.jobs.size) loop.last = 0;
  },
};

/** App events, for example App.emit('fonts') when the letters have arrived. */
const bus = {};
App.emit = (name, value) => [...(bus[name] || [])].forEach((fn) => fn(value));
App.listen = (name, fn) => {
  (bus[name] = bus[name] || new Set()).add(fn);
  return () => bus[name].delete(fn);
};

App.esc = (text) => String(text == null ? '' : text).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
App.el = (code) => {
  const t = document.createElement('template');
  t.innerHTML = String(code).trim();
  return t.content.firstElementChild;
};
App.digits = (text) => String(text).replace(/\d/g, '<span class="dg">$&</span>');
/** Mixes two #rrggbb colours: a = how much of the first one. */
App.mix = (one, two, a) => {
  const n = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(n(one, i) * a + n(two, i) * (1 - a)).toString(16).padStart(2, '0')).join('');
};
App.told = (text) => {
  const p = document.getElementById('told'); // read out by screen readers only
  if (p) p.textContent = text;
};

/** Font size at which the text of el is `width` px wide and not higher than maxHeight. */
App.fit = (el, width, maxHeight) => {
  const s = el.style;
  const keep = [s.whiteSpace, s.width, s.display, s.maxWidth];
  const look = getComputedStyle(el);
  const lines = /^pre/.test(look.whiteSpace);
  s.fontSize = '100px';
  s.whiteSpace = lines ? 'pre' : 'nowrap';
  s.width = 'max-content';
  s.maxWidth = 'none';
  if (look.display === 'inline') s.display = 'inline-block';
  const w = el.offsetWidth || 1;
  const h = el.offsetHeight || 1;
  [s.whiteSpace, s.width, s.display, s.maxWidth] = keep;
  if (!lines) s.whiteSpace = 'nowrap';
  const size = Math.max(8, Math.min(width / w, (maxHeight || 1e6) / h) * 99.6);
  s.fontSize = size.toFixed(2) + 'px';
  return size;
};

App.measure = () => {
  App.W = window.innerWidth;
  App.H = window.innerHeight;
  html.dataset.device = 'phone';
};

// ---------------------------------------------------------------- ctx: what a piece gets
App.makeCtx = (root, who) => {
  const offs = []; // clean-up, last in, first out
  const timers = new Set();
  const anims = new Set();
  let alive = true;
  const ctx = Object.create(App);
  const safe = (fn) => (...a) => {
    if (!alive) return undefined;
    try {
      return fn(...a);
    } catch (e) {
      App.fail(who, e);
      return undefined;
    }
  };
  Object.assign(ctx, {
    root,
    who,
    /** Runs at the clean-up. */
    off(fn) {
      if (alive) offs.push(fn);
      else fn();
      return fn;
    },
    /** ctx.on(element, 'click', fn) or, for an app event, ctx.on('fonts', fn) */
    on(target, type, fn, opts) {
      if (!alive) return () => {};
      if (typeof target === 'string') return ctx.off(App.listen(target, safe(type)));
      const f = safe(fn);
      target.addEventListener(type, f, opts);
      return ctx.off(() => target.removeEventListener(type, f, opts));
    },
    /** fn(time, step) on every frame until it returns false. */
    raf(fn) {
      if (!alive) return () => {};
      const job = { fn, who };
      loop.jobs.add(job);
      loop.go();
      return ctx.off(() => loop.jobs.delete(job));
    },
    after(ms, fn) {
      if (!alive) return 0;
      const id = setTimeout(() => {
        timers.delete(id);
        safe(fn)();
      }, ms);
      timers.add(id);
      return id;
    },
    every(ms, fn) {
      if (!alive) return () => {};
      const id = setInterval(safe(fn), ms);
      return ctx.off(() => clearInterval(id));
    },
    /** Web Animation with the easings above. Instant for people who asked for less motion. */
    anim(el, frames, opts) {
      const o = { duration: 400, fill: 'backwards', ...(typeof opts === 'number' ? { duration: opts } : opts) };
      o.easing = ease(o.easing);
      if (App.reduced) Object.assign(o, { duration: 1, delay: 0, iterations: 1 });
      const a = el.animate(frames, o);
      a.finished.catch(() => {});
      if (!alive) a.cancel();
      else {
        anims.add(a);
        if (o.fill === 'backwards' || o.fill === 'none') a.finished.then(() => anims.delete(a), () => {});
      }
      return a;
    },
    fit(el, width, maxHeight) {
      const again = () => App.fit(el, width, maxHeight);
      ctx.on('fonts', again);
      return again();
    },
    live: (el, opts) => App.livePhoto(el, opts || {}, ctx),
    fig: (canvas, opts) => App.figure(canvas, opts || {}, ctx),
    person: (id, opts) => App.person(id, opts || {}, ctx),
    btn: (opts) => App.button(opts || {}, ctx),
    end() {
      if (!alive) return;
      alive = false;
      timers.forEach(clearTimeout);
      for (const fn of offs.splice(0).reverse()) {
        try {
          fn();
        } catch (e) {
          App.fail(who, e);
        }
      }
      anims.forEach((a) => a.cancel());
    },
  });
  Object.defineProperty(ctx, 'alive', { get: () => alive });
  return ctx;
};

// ---------------------------------------------------------------- pieces and their css
App.add = (kind, id, version) => {
  (App.versions[kind] = App.versions[kind] || {})[id] = version;
};
App.version = (kind, id) => (App.versions[kind] || {})[id];
const styled = new Set();
App.useCss = (kind, id) => {
  const key = kind + '/' + id;
  const css = (App.version(kind, id) || {}).css;
  if (!css || styled.has(key)) return;
  styled.add(key);
  const s = document.createElement('style');
  s.dataset.piece = key;
  s.textContent = css;
  document.head.append(s);
};

// ---------------------------------------------------------------- words
let openNo = Math.floor(Math.random() * 60); // another line on every visit
App.lineExists = (key) => !!(App.lines || {})[key];
/** A line from lines.js: with the name in it when we know it, else the twin without a name. */
App.say = (key, vars, back) => {
  const entry = (App.lines || {})[key];
  let list = entry;
  if (entry && typeof entry === 'object' && !Array.isArray(entry)) list = (App.me ? entry.n : entry.f) || entry.f;
  if (typeof list === 'string') list = [list];
  if (!list || !list.length) list = [back === undefined ? key : back];
  if (/^act\.(?!try)/.test(key)) list = [list[0]]; // buttons keep their words, people learn them
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const words = { me: App.me, friend: App.data.friend || 'Arun', time: '', ...vars };
  return String(list[(h + openNo) % list.length]).replace(/\{(\w+)\}/g, (_, k) => (words[k] === undefined ? '' : words[k]));
};
App.setName = (name) => {
  App.me = String(name || '').replace(/[<>&"'{}]/g, '').trim().slice(0, 14);
  if (App.onName) App.onName(App.me);
};

// ---------------------------------------------------------------- photos
const TAIL = { full: '', cut: '_cut', bg: '_bg', thumb: '_s' };
/** Address of a photo. kind: full | cut (the person alone) | bg (the place without the person) | thumb */
App.img = (name, kind = 'full') => {
  const info = App.photos[name];
  if (!info) console.warn('No photo named ' + name);
  else if ((kind === 'bg' && !info.bg) || (kind === 'cut' && !info.cut) || (kind === 'thumb' && info.plain)) kind = 'full';
  return `${BASE}photos/${name}${TAIL[kind]}.webp`;
};

/** A scene that was not shown yet, also over a refresh. filter: a tag, a list of tags or a function. */
App.nextScene = (filter) => {
  const fits =
    typeof filter === 'function'
      ? filter
      : (s) => !filter || [].concat(filter).some((t) => s.id === t || (s.tags || []).includes(t));
  let list = App.sceneList.filter(fits);
  if (!list.length) list = App.sceneList;
  let seen = [];
  try {
    seen = JSON.parse(localStorage.getItem('even-seen')) || [];
  } catch {
    /* storage is off */
  }
  let fresh = list.filter((s) => !seen.includes(s.id));
  if (!fresh.length) {
    const last = seen[seen.length - 1];
    seen = seen.filter((id) => !list.some((s) => s.id === id));
    fresh = list.length > 1 ? list.filter((s) => s.id !== last) : list;
  }
  const pick = fresh[Math.floor(Math.random() * fresh.length)];
  try {
    localStorage.setItem('even-seen', JSON.stringify([...seen, pick.id]));
  } catch {
    /* storage is off */
  }
  return pick;
};

// ---------------------------------------------------------------- people
/** A person drawn by the chosen person view. The one line that decides which view: PERSON_VIEW in src/app/choices.ts */
App.person = (p, opts, ctx) => {
  const size = opts.size || 'm';
  const w = opts.w || { s: 48, m: 112, l: 240 }[size];
  const o = { size, state: p.state || 'now', hidden: !!p.hidden, ...opts, w, h: opts.h || Math.round(w * (size === 's' ? 1 : 1.25)) };
  const view = App.state.person;
  App.useCss('person', view);
  const el = App.version('person', view).render(p, o, ctx);
  el.classList.add('v-person-' + view);
  Object.assign(el.dataset, { person: p.id, size: o.size, state: o.state, hidden: o.hidden ? '1' : '' });
  if (!el.getAttribute('aria-label')) {
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', p.name);
  }
  return el;
};

// ---------------------------------------------------------------- buttons
/* Every main button has the same skeleton. The chosen click piece (src/pieces/click) decides what a press looks like. */
const owner = new WeakMap(); // button -> the ctx it lives in
const wordOf = (key) => (App.lineExists('act.' + key) ? App.say('act.' + key) : App.lineExists(key) ? App.say(key) : key);
const face = (before, after, on) =>
  `<i class="fx-back"></i><span class="face"><span class="w old"${on ? ' aria-hidden="true"' : ''}>${App.esc(before)}</span>` +
  `<span class="w new"${on ? '' : ' aria-hidden="true"'}>${App.esc(after)}</span></span><i class="fx-front"></i>`;

/** opts: text or say (a key of lines.js), done (words after the press), act (function or 'go:page'), wide, small, toggle, on */
App.button = (opts, ctx) => {
  const before = opts.text || wordOf(opts.say || 'start');
  const after = opts.done ? wordOf(opts.done) : before;
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn th-btn' + (opts.wide ? ' wide' : '') + (opts.small ? ' small' : '');
  b.dataset.state = opts.on ? 'on' : 'off';
  if (typeof opts.act === 'function') b._act = opts.act;
  else b.dataset.act = opts.act || '';
  if (opts.toggle) {
    b._toggle = true;
    b.setAttribute('aria-pressed', !!opts.on);
  }
  b._words = [before, after];
  b.innerHTML = face(before, after, !!opts.on);
  owner.set(b, ctx);
  dress(b);
  return b;
};
function callClick(b, what, args) {
  const v = App.version('click', b._click);
  if (!v || !v[what]) return undefined;
  try {
    return v[what](...args);
  } catch (e) {
    App.fail('click/' + b._click, e);
    return undefined;
  }
}
/** Puts the chosen click piece on a button. */
function dress(b) {
  const id = App.state.click;
  App.useCss('click', id);
  b.classList.add('v-click-' + id);
  b._click = id;
  requestAnimationFrame(() => {
    if (b._click !== id || !b.isConnected || b._ready) return;
    b._ready = true;
    callClick(b, 'prepare', [b, owner.get(b)]);
  });
}
/** Another click piece was chosen in Settings: all buttons on the screen change at once. */
App.redressButtons = () => {
  for (const b of document.querySelectorAll('.btn')) {
    if (b._click === App.state.click && b._ready) continue;
    if (b._ready) callClick(b, 'clean', [b, owner.get(b)]);
    b.classList.remove('v-click-' + b._click);
    b.removeAttribute('style');
    b._ready = false;
    b.innerHTML = face(b._words[0], b._words[1], b.dataset.state === 'on');
    dress(b);
  }
};
function turn(b, on) {
  b.dataset.state = on ? 'on' : 'off';
  if (b._toggle) b.setAttribute('aria-pressed', on);
  b.querySelector('.old')?.toggleAttribute('aria-hidden', on);
  b.querySelector('.new')?.toggleAttribute('aria-hidden', !on);
  const played = Promise.resolve(callClick(b, 'commit', [b, on, owner.get(b)])).catch(() => {});
  return Promise.race([played, new Promise((ok) => setTimeout(ok, 900))]);
}
/** Underlined words that do something. */
App.link = (text, act) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'lnk';
  b.textContent = text;
  if (typeof act === 'function') b._act = act;
  else if (act) b.dataset.act = act;
  return b;
};

/** App.go is set by React (src/app/nav.ts). A piece asks for a page with ctx.go('today') or data-act="go:today". */
App.go = () => {};
App.act = (what, from) => {
  if (typeof what === 'function') return what(from, from && from.dataset.state === 'on');
  if (what && what.startsWith('go:')) return App.go(what.slice(3), { from });
  return undefined;
};

/** One listener for all buttons that pieces draw. React buttons use their own onClick. */
App.fingers = (root) => {
  let down = null;
  const letGo = () => {
    if (down) callClick(down, 'release', [down, owner.get(down)]);
    down = null;
  };
  const inside = (b, e) => {
    const r = b.getBoundingClientRect();
    return e.clientX > r.left - 12 && e.clientX < r.right + 12 && e.clientY > r.top - 12 && e.clientY < r.bottom + 12;
  };
  root.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.btn');
    if (!b || b.disabled || e.button > 0) return;
    down = b;
    callClick(b, 'press', [b, e, owner.get(b)]);
  });
  root.addEventListener('pointermove', (e) => down && !inside(down, e) && letGo(), { passive: true });
  for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, letGo);
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const what = b._act || b.dataset.act;
    if (!what) return;
    if (b._toggle) {
      const on = b.dataset.state !== 'on';
      turn(b, on);
      App.act(what, b);
    } else if (b.classList.contains('btn')) {
      // the press is seen first, then it happens
      turn(b, true).then(() => b.isConnected && (b.dataset.state = 'off'));
      setTimeout(() => App.act(what, b), App.reduced ? 0 : 240);
    } else App.act(what, b);
  });
};
