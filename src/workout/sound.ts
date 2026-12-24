/* What you hear, so the phone can lie down: a voice that says what comes next, and a soft beat made in the browser.
   In the last ten seconds of a core move the music goes away, then it comes back. (Idea from a cycling coach, see NOTES.) */
import { BEAT, type Session } from './session';

let audio: AudioContext | null = null;
let master: GainNode | null = null;

/** Must be called inside a tap: phones only allow sound after one. */
export function unlockSound() {
  try {
    audio ??= new AudioContext();
    void audio.resume();
    if (!master) {
      master = audio.createGain();
      master.gain.value = 0;
      master.connect(audio.destination);
    }
    // an empty sentence wakes the voice up on iPhones
    if ('speechSynthesis' in window) speechSynthesis.speak(new SpeechSynthesisUtterance(' '));
  } catch {
    /* no sound here, the screen still says everything */
  }
}

let voice: SpeechSynthesisVoice | undefined;
export function speak(text: string) {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  const all = speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en'));
  voice ??= all.find((v) => /natural|enhanced|premium|samantha|google/i.test(v.name)) ?? all[0];
  if (voice) u.voice = voice;
  u.rate = 0.96;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

const NOTES = [110, 110, 146.83, 98]; // A, A, D, G: one bass note for each beat of 3.2 seconds

/** One down and up: four soft kicks, light hats between them, a bass note and a quiet chord. */
function bar(at: number, n: number) {
  if (!audio || !master) return;
  const quarter = BEAT / 4;
  const tone = (freq: number, from: number, long: number, loud: number, type: OscillatorType) => {
    const o = audio!.createOscillator();
    const g = audio!.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, from);
    g.gain.exponentialRampToValueAtTime(loud, from + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, from + long);
    o.connect(g).connect(master!);
    o.start(from);
    o.stop(from + long + 0.05);
    return o;
  };
  for (let i = 0; i < 4; i++) {
    const t = at + i * quarter;
    const kick = tone(120, t, 0.24, 0.7, 'sine');
    kick.frequency.exponentialRampToValueAtTime(44, t + 0.16);
    tone(6200, t + quarter / 2, 0.035, 0.03, 'square');
  }
  const root = NOTES[n % NOTES.length];
  tone(root / 2, at, quarter * 1.8, 0.28, 'triangle');
  tone(root / 2, at + quarter * 2.5, quarter, 0.2, 'triangle');
  for (const step of [1, 1.5, 2.25]) tone(root * step * 2, at, BEAT * 0.95, 0.035, 'sine');
}

/** Connects voice and beat to a workout. Gives back { mute, stop }. */
export function playAlong(s: Session, muted: boolean) {
  let on = !muted;
  let scheduled = -1; // the last bar that was planned
  const loud = (value: number, seconds: number) => {
    if (!audio || !master) return;
    master.gain.cancelScheduledValues(audio.currentTime);
    master.gain.setTargetAtTime(on ? value : 0, audio.currentTime, seconds / 3);
  };
  const say = (text: string) => on && speak(text);

  const introduce = () => {
    const first = s.block === 0;
    say(`${first ? 'Hey. Take your time.' : 'And breathe. Next,'} ${s.move.name}. ${s.move.help}`);
  };
  loud(0.35, 2);
  introduce();

  const offs = [
    s.on('rest', () => {
      loud(0.35, 1);
      introduce();
    }),
    s.on('go', () => {
      loud(0.8, 0.4);
      say('Go.');
    }),
    s.on('second', (n) => {
      if (s.resting && n === 3) say('Three.');
      if (s.resting) return;
      if (n === 20) say('Half way.');
      if (n === 10 && s.family === 'core') loud(0, 0.8); // quiet: only you and your breath
      if (n === 5) say('Last five.');
    }),
    s.on('pose', () => {
      if (!s.resting && !s.paused) say(s.move.name);
    }),
    s.on('frame', () => {
      if (!audio || !master) return;
      const next = Math.floor(s.beat / BEAT) + 1;
      if (next === scheduled || (s.paused && !s.together)) return;
      scheduled = next;
      bar(audio.currentTime + Math.max(0.02, next * BEAT - s.beat), next);
    }),
    s.on('end', () => {
      loud(0, 2.5);
      say(s.friend ? 'Done. Both of you.' : 'Done. That was it.');
    }),
  ];
  return {
    mute(off: boolean) {
      on = !off;
      loud(on ? 0.7 : 0, 0.3);
      if (off && 'speechSynthesis' in window) speechSynthesis.cancel();
    },
    stop() {
      offs.forEach((off) => off());
      loud(0, 0.6);
      if ('speechSynthesis' in window && !s.ended) speechSynthesis.cancel();
    },
  };
}
