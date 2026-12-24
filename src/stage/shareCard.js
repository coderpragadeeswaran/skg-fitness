import { App } from './app';
/* The finish card as a picture (1080 x 1350, the 4:5 of chats and feeds). It is painted here on the phone and goes nowhere
   until the person picks somebody in the share menu. */

const W = 1080;
const H = 1350;
const load = (src) =>
  new Promise((ok, no) => {
    const i = new Image();
    i.crossOrigin = 'anonymous';
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });

async function paint({ photo, cut, focus = [0.5, 0.5], text, done }) {
  const place = await load(photo);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  const k = Math.max(W / place.naturalWidth, H / place.naturalHeight);
  const w = place.naturalWidth * k;
  const h = place.naturalHeight * k;
  const left = Math.min(0, Math.max(W - w, W / 2 - focus[0] * w));
  const top = Math.min(0, Math.max(H - h, H / 2 - focus[1] * h));
  x.drawImage(place, left, top, w, h);

  // a soft shade above and below, so the words can be read on every photo
  const shade = x.createLinearGradient(0, 0, 0, H);
  for (const [at, a] of [[0, 0.42], [0.35, 0.12], [0.55, 0], [0.75, 0.3], [1, 0.78]]) shade.addColorStop(at, `rgba(0,0,0,${a})`);
  x.fillStyle = shade;
  x.fillRect(0, 0, W, H);

  // the line of the day, as big as it fits
  const look = getComputedStyle(document.documentElement);
  const family = look.getPropertyValue('--d');
  const weight = look.getPropertyValue('--d-w');
  const lines = text.split('\n').flatMap((l) => (l.length > 14 ? halves(l) : [l]));
  x.font = `${weight} 100px ${family}`;
  // the words end where the person begins, so nobody hides them
  const room = cut ? Math.min(560, Math.max(250, top + cut.at.y * h + 60)) : 560;
  const size = Math.min(330, (100 * (W - 120)) / Math.max(...lines.map((l) => x.measureText(l).width)), room / lines.length);
  x.font = `${weight} ${size}px ${family}`;
  x.fillStyle = '#fff';
  x.textBaseline = 'alphabetic';
  lines.forEach((l, i) => x.fillText(l, 60, 70 + size * (0.8 + i * 0.92)));

  // the person stands in front of the words
  if (cut) {
    const person = await load(cut.src);
    x.drawImage(person, left + cut.at.x * w, top + cut.at.y * h, cut.at.w * w, cut.at.h * h);
    x.globalAlpha = 0.8;
    const low = x.createLinearGradient(0, H * 0.7, 0, H);
    low.addColorStop(0, 'rgba(0,0,0,0)');
    low.addColorStop(1, 'rgba(0,0,0,.85)');
    x.fillStyle = low;
    x.fillRect(0, H * 0.7, W, H * 0.3);
    x.globalAlpha = 1;
  }
  const small = look.getPropertyValue('--t');
  x.fillStyle = '#fff';
  x.font = `700 44px ${small}`;
  x.fillText(`${done.what}, ${done.min} min`, 60, H - 118);
  x.font = `500 38px ${small}`;
  x.fillText(done.withWhom, 60, H - 64);
  x.textAlign = 'right';
  x.font = `700 44px ${small}`;
  x.fillText(App.name, W - 60, H - 64);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/jpeg', 0.92));
}
function halves(line) {
  const words = line.split(' ');
  const mid = Math.ceil(words.length / 2);
  return words.length < 2 ? [line] : [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
}

/** -> what happened, in words for the person ('' = the share menu was closed) */
App.shareCard = async (card) => {
  const blob = await paint(card);
  const file = new File([blob], App.name.toLowerCase() + '.jpg', { type: 'image/jpeg' });
  const phone = window.matchMedia('(pointer: coarse)').matches; // a laptop saves the picture instead
  if (phone && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: 'I finished this.' });
      return 'Sent';
    } catch (e) {
      if (e.name === 'AbortError') return '';
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = App.name.toLowerCase() + '.jpg';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  return 'Saved as a picture';
};
