/* The sparks of the black and lime looks: small stars at the edges of the page, never behind words. And the cards: `seen` = in sight now
   (their light stands still while nobody sees it), `in` = seen once, so in Black and lime V they come in one after the other, only the first time. */
import { useEffect } from 'react';
import { useNav, type PageName } from '../app/nav';

const PHOTOS: PageName[] = ['landing', 'hello', 'workout', 'live', 'done']; // the photo is enough there
/** Which edge, how far down (%), how big (px), the colour, seconds of one twinkle. */
const STARS: ['l' | 'r', number, number, 'lime' | 'white' | 'gold', number][] = [
  ['l', 14, 9, 'lime', 7],
  ['r', 22, 6, 'white', 9],
  ['l', 38, 4, 'gold', 8],
  ['r', 45, 11, 'lime', 11],
  ['l', 58, 6, 'white', 10],
  ['r', 66, 4, 'gold', 7],
  ['l', 77, 8, 'lime', 9],
  ['r', 84, 7, 'lime', 8],
];

export function Sparks() {
  const { page, n } = useNav();
  useEffect(() => {
    const root = document.getElementById('stage')!;
    const seen = new IntersectionObserver((all) => {
      let nth = 0;
      for (const { target, isIntersecting } of all) {
        const el = target as HTMLElement;
        el.classList.toggle('seen', isIntersecting);
        if (!isIntersecting || el.classList.contains('in')) continue;
        el.style.setProperty('--wait', nth++ * 70 + 'ms');
        el.classList.add('in');
      }
    });
    const watch = () => root.querySelectorAll('.card, .choose').forEach((el) => seen.observe(el));
    const more = new MutationObserver(watch);
    more.observe(root, { childList: true, subtree: true });
    watch();
    return () => {
      seen.disconnect();
      more.disconnect();
    };
  }, [n]);
  if (PHOTOS.includes(page)) return null;
  return (
    <div className="sparks" aria-hidden="true">
      {STARS.map(([edge, top, size, colour, time], i) => (
        <svg key={i} viewBox="-8 -8 16 16" className={edge + ' ' + colour} style={{ top: top + '%', width: size * 1.6, height: size * 1.6, animationDuration: time + 's', animationDelay: -i * 2.3 + 's' }}>
          <path d="M0-8C.9-2 2-.9 8 0 2 .9.9 2 0 8-.9 2-2 .9-8 0-2-.9-.9-2 0-8z" fill="currentColor" />
        </svg>
      ))}
    </div>
  );
}
