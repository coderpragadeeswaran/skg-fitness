import { App } from './app';
/* A photo in three layers: the place, then the words, then the person. So big words can stand BEHIND somebody.
   The photo itself never moves or shakes. With a mouse, two things answer:
     over the words   the words come in front of the person or the mountain
     over the person  the person comes a little nearer and the place goes soft, like a portrait photo
   Photos with many people, or without a separate person, only answer on the words. */

const cap = (v, a, b) => Math.min(b, Math.max(a, v));
const CROWDS = ['liked10', 'liked12', 'liked20', 'liked23', 'liked35', 'liked72', 'liked82', 'road02']; // many people or a place: only the words react

App.livePhoto = (el, opts, ctx) => {
  const info = App.photos[opts.photo];
  const box = { x: 0, y: 0, k: 1, w: 0, h: 0 };
  let pos = opts.pos || info.focus || [0.5, 0.5];
  let zoom = opts.zoom || 1;
  el.classList.add('live');
  el.dataset.live = opts.photo;

  const layered = !!info.cut && opts.layers !== false && !opts.only;
  const layer = (kind, z) => {
    const frame = document.createElement('div');
    frame.className = 'lv lv-' + kind;
    frame.style.zIndex = z;
    const img = new Image();
    img.crossOrigin = 'anonymous'; // so the app may measure how light the photo is, also when photos come from another server
    img.alt = '';
    img.draggable = false;
    img.decoding = 'async';
    img.src = ctx.img(opts.photo, kind === 'cut' ? 'cut' : layered || opts.only === 'bg' ? 'bg' : 'full');
    frame.append(img);
    el.append(frame);
    return frame;
  };
  const bg = layer('bg', -3);
  const cut = layered ? layer('cut', -1) : null;
  const words = opts.text || null;
  if (words) {
    words.classList.add('lv-t');
    words.style.zIndex = -2;
    el.append(words);
  }

  /** pos = the photo point that stands in the middle, zoom 1 = the photo just covers the frame. */
  const place = () => {
    const W = el.clientWidth || ctx.W;
    const H = el.clientHeight || ctx.H;
    box.k = Math.max(W / info.w, H / info.h) * Math.max(zoom, 1);
    box.w = info.w * box.k;
    box.h = info.h * box.k;
    box.x = cap(W / 2 - pos[0] * box.w, W - box.w, 0);
    box.y = cap(H / 2 - pos[1] * box.h, H - box.h, 0);
    Object.assign(bg.style, { left: box.x + 'px', top: box.y + 'px', width: box.w + 'px', height: box.h + 'px' });
    if (cut) {
      const c = info.cut;
      Object.assign(cut.style, {
        left: box.x + c.x * box.w + 'px',
        top: box.y + c.y * box.h + 'px',
        width: c.w * box.w + 'px',
        height: c.h * box.h + 'px',
      });
    }
  };
  place();

  const px = (p) => {
    const at = [box.x + p[0] * box.w, box.y + p[1] * box.h];
    return Object.assign(at, { x: at[0], y: at[1] });
  };
  const rect = (name) => {
    const r = (name === 'cut' && info.cut) || (name === 'person' && (info.person || info.cut)) || { x: 0, y: 0, w: 1, h: 1 };
    const [x, y] = px([r.x, r.y]);
    return { x, y, w: r.w * box.w, h: r.h * box.h };
  };
  const pictures = [bg, cut].filter(Boolean).map((f) => f.firstChild.decode().catch(() => {}));
  const live = {
    el,
    bg,
    cut,
    box,
    photo: opts.photo,
    px,
    rect,
    ready: Promise.race([Promise.all(pictures), new Promise((ok) => setTimeout(ok, 4000))]),
    to(o) {
      pos = o.pos || pos;
      zoom = o.zoom || zoom;
      place();
      return Promise.resolve();
    },
    stop() {},
  };
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && opts.hover !== false) hover(live, words, info, ctx);
  return live;
};

/** The two answers to a mouse. A finger never starts them, and a click does nothing here. */
function hover(live, words, info, ctx) {
  const { el, bg, cut } = live;
  const big = words && words.querySelector('.d');
  if (!big && !cut) return;
  const crowd = CROWDS.includes(live.photo) || info.many;
  let mode = '';
  let front = null; // a copy of the words, in front of the person
  let shape = null; // small picture of the person, to know if the mouse is really on the body
  if (cut) {
    live.ready.then(() => {
      const c = document.createElement('canvas');
      c.width = c.height = 48;
      shape = c.getContext('2d', { willReadFrequently: true });
      shape.drawImage(cut.firstChild, 0, 0, 48, 48);
    });
  }
  const within = (r, x, y) => x > r.left && x < r.right && y > r.top && y < r.bottom;
  const onBody = (x, y) => {
    if (!cut || !shape || crowd) return false;
    const r = cut.getBoundingClientRect();
    if (!within(r, x, y)) return false;
    try {
      return shape.getImageData(((x - r.left) / r.width) * 48, ((y - r.top) / r.height) * 48, 1, 1).data[3] > 90;
    } catch {
      return true; // pictures from another address may not be read: the frame around the person is good enough
    }
  };
  const set = (next) => {
    if (next === mode) return;
    mode = next;
    el.classList.toggle('near', mode === 'person');
    if (mode === 'words' && cut) {
      front = words.cloneNode(true);
      front.setAttribute('aria-hidden', 'true');
      front.classList.add('lv-front');
      front.style.zIndex = 0;
      el.append(front);
      ctx.anim(front, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ans' });
    } else if (front) {
      const old = front;
      front = null;
      ctx.anim(old, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'io', fill: 'forwards' }).finished.then(() => old.remove(), () => old.remove());
    }
  };
  ctx.on(el, 'pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.buttons) return set('');
    // the body first where it covers the words, the words everywhere else
    const body = onBody(e.clientX, e.clientY);
    const text = big && within(big.getBoundingClientRect(), e.clientX, e.clientY);
    if (mode === 'words' && text) return undefined;
    return set(body ? 'person' : text ? 'words' : '');
  });
  ctx.on(el, 'pointerleave', () => set(''));
  ctx.on(el, 'pointerdown', () => set(''));
  void bg;
}
