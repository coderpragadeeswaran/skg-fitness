import './together/allow';
import { createRoot } from 'react-dom/client';
import { LaptopFrame } from './LaptopFrame';
import { stayFresh } from './app/fresh';
import { isWide } from './app/screen';
import './css/frame.css';

/* On a wide window the app opens inside a phone (an iframe of itself with ?phone), or fills the window if you chose that in Settings.
   On a phone it fills the screen. */
const inPhone = new URLSearchParams(location.search).has('phone');
const root = createRoot(document.getElementById('root')!);

if (!inPhone && window.innerWidth >= 600 && !isWide()) root.render(<LaptopFrame />);
else void import('./App').then(({ App }) => root.render(<App />));
if (import.meta.env.PROD && !inPhone) stayFresh();
