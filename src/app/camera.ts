/* The picture for a streak. The camera opens only when somebody taps it, and closes right after.
   What goes out is always a small new drawing of the picture. So the place where it was taken, which phones write into a photo, is not in it. */
const WIDE = 720;
const HIGH = 960;
const MOST = 380_000; // letters, the server takes no more than 400000

/** Shows the camera in `video`. Says how to close it. Throws when there is none or the answer was no. */
export async function openCamera(video: HTMLVideoElement, side: 'user' | 'environment') {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: side, width: { ideal: 1280 }, height: { ideal: 960 } } });
  video.srcObject = stream;
  await video.play().catch(() => {});
  return () => {
    for (const track of stream.getTracks()) track.stop();
    video.srcObject = null;
  };
}

/** A small jpeg as text. mirror = like in a mirror, the way people know their own face. */
export function shrink(from: HTMLVideoElement | HTMLImageElement, mirror = false): string {
  const [w, h] = from instanceof HTMLVideoElement ? [from.videoWidth, from.videoHeight] : [from.naturalWidth, from.naturalHeight];
  if (!w || !h) throw new Error('No picture yet');
  const canvas = Object.assign(document.createElement('canvas'), { width: WIDE, height: HIGH });
  const pen = canvas.getContext('2d')!;
  const k = Math.max(WIDE / w, HIGH / h);
  if (mirror) pen.setTransform(-1, 0, 0, 1, WIDE, 0);
  pen.drawImage(from, (WIDE - w * k) / 2, (HIGH - h * k) / 2, w * k, h * k);
  let text = '';
  for (let good = 0.8; good > 0.2; good -= 0.12) {
    text = canvas.toDataURL('image/jpeg', good);
    if (text.length < MOST) break;
  }
  return text;
}
export async function shrinkFile(url: string) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return shrink(img);
}
