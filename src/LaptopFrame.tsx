import { useEffect, useState } from 'react';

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
  return (
    <main className="table">
      <p className="table-word" aria-hidden="true">
        Even
      </p>
      <div className="phone" style={{ width: size.w, height: size.h }}>
        <iframe src={src} title="Even, the app" allow="autoplay; clipboard-write; web-share; screen-wake-lock; camera" />
      </div>
    </main>
  );
}
