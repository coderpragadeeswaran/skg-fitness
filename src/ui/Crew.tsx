/* How people are shown. Three ways, chosen in Settings:
   dots   a portrait printed in dots, like in a newspaper
   side   everybody is one tall slice of a photo, a tap opens it
   sky    no picture of the person, but the sky over their city at this minute
   Real friends have no photo in the app. They get their first letter, a colour, or the sky of the hour you moved together. */
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { App } from '../stage';
import { SAMPLES, type Face, type Sample } from '../app/people';
import { useSize } from '../app/screen';
import { useStore } from '../app/store';
import { MainButton } from './parts';

const file = (name: string) => `${import.meta.env.BASE_URL}people/${name}.webp`;
const COLOURS = 7; // --c0 to --c6 in people.css
const colourOf = (id: string) => {
  const sample = SAMPLES.findIndex((s) => s.id === id);
  if (sample >= 0) return sample;
  let n = 0;
  for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return n % COLOURS;
};
const colour = (id: string) => `var(--c${colourOf(id)})`;
/** Twice the size on a wide window, where two of them stand next to each other. */
const scale = () => (App.device === 'laptop' ? Math.min(2.1, App.W / 660) : 1);
/** As large as the room allows, measured in the letters of the theme, so a name always stays on one line. */
function nameSize(name: string, most: number, room: number): CSSProperties {
  const css = getComputedStyle(document.documentElement);
  const pen = document.createElement('canvas').getContext('2d')!;
  pen.font = `${css.getPropertyValue('--d-w')} 100px ${css.getPropertyValue('--d')}`;
  const wide = pen.measureText(name).width; // at 100 px
  most *= scale();
  room *= scale();
  return { fontSize: Math.min(most * Number(css.getPropertyValue('--k')), (room / wide) * 100) + 'px' };
}

/** A list of people. */
export function Crew({ people }: { people: Face[] }) {
  const way = useStore((s) => s.choices.person);
  useStore((s) => s.choices.theme); // other letters, other sizes
  useSize();
  if (way === 'side') return <Slices people={people} />;
  return (
    <ul className={'bands ' + way}>
      {people.map((p, i) => (
        <li key={p.id}>{way === 'sky' ? <SkyBand {...p} /> : <DotBand {...p} left={i % 2 === 1} tall={i === 0 && !!p.sample} />}</li>
      ))}
    </ul>
  );
}

/** One person as a small square, for example next to "with Arun". */
export function PersonView({ name, sample, at }: { name: string; sample?: Sample; at?: number }) {
  const way = useStore((s) => s.choices.person);
  const id = sample?.id ?? name;
  if (way === 'sky') {
    const { hour, sky } = skyOf(sample, at);
    return (
      <div className={'portrait sky ' + sky.ink} style={{ backgroundImage: `url(${file('sky-' + sky.id)})` }} role="img" aria-label={`${name}, ${hour}`}>
        <span className="d">{hour.slice(0, 2)}</span>
      </div>
    );
  }
  return (
    <div className={`portrait ${way} ${id}`} style={{ background: colour(id) }} role="img" aria-label={name}>
      {!sample ? <DotLetter name={name} w={60} h={60} cell={3.4} /> : way === 'side' ? <Slice sample={sample} h={150} w={60} /> : <img src={file(id)} alt="" />}
    </div>
  );
}

// ------------------------------------------------------------ printed in dots
function DotBand({ id, name, sample, line, call, onGo, left, tall }: Face & { left: boolean; tall: boolean }) {
  return (
    <button type="button" className={'person-band' + (left ? ' left' : '') + (tall ? ' tall' : '')} style={{ background: colour(id) }} onClick={onGo}>
      {sample ? <img className={'print ' + id} src={file(id)} alt="" /> : <DotLetter name={name} w={Math.round(150 * scale())} h={App.device === 'laptop' ? 300 : 160} cell={5 * scale()} />}
      <span className="who">
        <span className="d" style={nameSize(name, tall ? 100 : 72, App.device === 'laptop' ? 145 : tall ? 192 : 180)}>
          {name}
        </span>
        <span>{line}</span>
        <u>{call}</u>
      </span>
    </button>
  );
}

/** The first letter of a name, printed the same way as a portrait: big dots at the top, small ones at the bottom. */
function DotLetter({ name, w, h, cell }: { name: string; w: number; h: number; cell: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const theme = useStore((s) => s.choices.theme);
  useLayoutEffect(() => {
    const draw = () => {
      const c = canvas.current!;
      const letter = (Array.from(name.trim())[0] ?? '?').toUpperCase();
      // 1. the letter, plain, one pixel for each point
      const plain = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true })!;
      const css = getComputedStyle(document.documentElement);
      plain.font = `${css.getPropertyValue('--d-w')} ${h * 1.12}px ${css.getPropertyValue('--d')}`;
      plain.textAlign = 'center';
      plain.fillText(letter, w / 2, h * 0.9, w * 0.96);
      const ink = plain.getImageData(0, 0, w, h).data;
      // 2. the same letter as dots
      const sharp = 2;
      c.width = w * sharp;
      c.height = h * sharp;
      const pen = c.getContext('2d')!;
      pen.scale(sharp, sharp);
      pen.fillStyle = '#15110b';
      for (let row = 0, y = cell / 2; y < h; row++, y += cell * 0.866)
        for (let x = row % 2 ? cell : cell / 2; x < w; x += cell) {
          if (ink[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] < 128) continue;
          pen.beginPath();
          pen.arc(x, y, cell * (0.62 - 0.34 * (y / h) - 0.08 * (x / w)), 0, 7);
          pen.fill();
        }
    };
    draw();
    return App.listen('fonts', draw);
  }, [name, w, h, cell, theme]);
  return <canvas ref={canvas} className="letter" style={{ width: w, height: h }} aria-hidden="true" />;
}

// ------------------------------------------------------------ side by side
/** Height of the slices. */
const tall = () => (App.device === 'laptop' ? Math.max(400, App.H - 270) : 400);

/** The photo stands still behind its slice, so it does not move when the slice opens. */
function Slice({ sample, h, w }: { sample: Sample; h: number; w?: number }) {
  const { id, x, y, zoom } = sample.photo;
  const p = App.photos[id];
  // on a wide window an open slice is broad, the photo has to fill it on both sides of the person
  const open = App.device === 'laptop' && !w ? App.W / 3 + 110 : 0;
  const wide = Math.max((h * zoom * p.w) / p.h, open / 2 / Math.min(x, 1 - x));
  const high = (wide * p.h) / p.w;
  const box = w ?? h;
  const top = Math.max(box - high, Math.min(0, box / 2 - y * high));
  return <img src={App.img(id)} alt="" style={{ height: high, width: wide, top, left: `calc(50% - ${(x * wide).toFixed(1)}px)` }} />;
}

function Slices({ people }: { people: Face[] }) {
  const [open, setOpen] = useState('');
  const one = people.find((p) => p.id === open);
  const photos = people.some((p) => p.sample);
  const low = App.device === 'laptop' ? 300 : 220; // without photos
  return (
    <div className={'side-by-side' + (photos ? ' photos' : '')}>
      <ul className="slices" style={{ height: photos ? tall() : low }}>
        {people.map((p) => (
          <li key={p.id} className={p.id === open ? 'open' : ''}>
            <button type="button" aria-pressed={p.id === open} aria-label={p.name} style={{ background: colour(p.id) }} onClick={() => setOpen(p.id === open ? '' : p.id)}>
              {p.sample ? <Slice sample={p.sample} h={tall()} /> : null}
              <span className={'d' + (p.sample ? '' : ' along')} style={p.sample ? undefined : nameSize(p.name, 74, App.device === 'laptop' ? 130 : 185)}>
                {p.name}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="chosen" aria-live="polite">
        {one ? (
          <>
            <p>
              <b>{one.name}</b>, {one.line}
            </p>
            <MainButton key={one.id} text={one.call} onPress={one.onGo} />
          </>
        ) : (
          <p>Tap a slice and it opens.</p>
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------ their sky now
type Sky = { until: number; id: string; ink: 'dark' | 'light' };
const SKIES: Sky[] = [
  { until: 5, id: 'night', ink: 'light' },
  { until: 7, id: 'pink', ink: 'light' },
  { until: 8, id: 'dawn', ink: 'dark' },
  { until: 10, id: 'clouds', ink: 'light' },
  { until: 13, id: 'day', ink: 'dark' },
  { until: 15, id: 'noon', ink: 'dark' },
  { until: 17, id: 'late', ink: 'dark' },
  { until: 19, id: 'gold', ink: 'light' },
  { until: 20, id: 'red', ink: 'light' },
  { until: 24, id: 'blue', ink: 'light' },
];
/** The clock and the sky: in the city of a sample now, for a friend at the hour when you moved together. */
function skyOf(sample?: Sample, at?: number) {
  const hour = new Date(at ?? Date.now()).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: sample?.zone });
  return { hour, sky: SKIES.find((s) => Number(hour.slice(0, 2)) < s.until)! };
}

function SkyBand({ name, sample, line, call, at, onGo }: Face) {
  const { hour, sky } = skyOf(sample, at);
  return (
    <button type="button" className={'person-band ' + sky.ink} style={{ backgroundImage: `url(${file('sky-' + sky.id)})` }} onClick={onGo}>
      <span className="who">
        <span className="d" style={nameSize(name, 88, App.device === 'laptop' ? 170 : 195)}>
          {name}
        </span>
        <span>{sample ? `${sample.city}, ${line}` : 'the sky when you two moved'}</span>
        <u>{call}</u>
      </span>
      <span className="d hour" dangerouslySetInnerHTML={{ __html: App.digits(hour) }} />
    </button>
  );
}
