import { useEffect, useRef, useState } from 'react';
import { NAME } from './app/name';
import { onLaptop, showIn } from './app/screen';

const sizeNow = () => ({ w: 390, h: Math.min(844, window.innerHeight - 40) });

/** The laptop view: a phone in the middle, the app inside it. */
export function LaptopFrame() {
  const [size, setSize] = useState(sizeNow);
  const [src] = useState(() => `${location.pathname}?phone${location.search.replace('?', '&')}${location.hash}`);
  useEffect(() => {
    const again = () => setSize(sizeNow());
    window.addEventListener('resize', again);
    return () => window.removeEventListener('resize', again);
  }, []);
  // not in the middle of a workout. The app changes its address without an event, so this looks from time to time
  const app = useRef<HTMLIFrameElement>(null);
  const [free, setFree] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => setFree(onLaptop() && !/^#\/(workout|done|live|onemove)/.test(app.current?.contentWindow?.location.hash ?? '')), 500);
    return () => clearInterval(timer);
  }, []);
  return (
    <main className="table">
      <p className="table-word" aria-hidden="true">
        {NAME}
      </p>
      <div className="phone" style={{ width: size.w, height: size.h }}>
        <iframe ref={app} src={src} title={NAME} allow="autoplay; clipboard-write; web-share; screen-wake-lock; camera" />
      </div>
      {free && (
        <button type="button" className="other-view" onClick={() => showIn('wide')}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 5h16v11H4zM2 19.500h20" />
          </svg>
          Full laptop view
        </button>
      )}
    </main>
  );
}
