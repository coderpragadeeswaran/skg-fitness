/* Phone or whole window. A phone always gets the phone screens. On a laptop the app lies in a drawn phone (the start),
   or it fills the window: a choice in Settings, or ?wide in the address. The wide sizes are in src/css/wide.css. */
import { create } from 'zustand';
import { App } from '../stage/app';
import { hasMouse } from './cursor';
import { useStore } from './store';

const WIDE_FROM = 900; // px
const inPhone = new URLSearchParams(location.search).has('phone');

export const isWide = () => !inPhone && window.innerWidth >= WIDE_FROM && useStore.getState().choices.screen === 'wide';
/** The choice only makes sense where there is room for it. Inside the drawn phone the window around it counts. */
export const canBeWide = () => (window.top ?? window).innerWidth >= WIDE_FROM;

/** Phones and tablets never see the buttons that switch the view. */
export const onLaptop = () => canBeWide() && hasMouse();
/** The two buttons: "Full laptop view" beside the drawn phone, "Phone view" in the bar. */
export function showIn(screen: 'phone' | 'wide') {
  void useStore.persist.rehydrate(); // the page around the phone does not know yet what was saved inside it
  useStore.getState().choose('screen', screen);
  reopen();
}
/** Opens the same page again in the other view. */
export function reopen() {
  const top = window.top ?? window;
  const url = new URL(top.location.href);
  url.searchParams.delete('wide');
  url.hash = (document.querySelector('iframe')?.contentWindow ?? window).location.hash;
  top.history.replaceState(null, '', url);
  top.location.reload();
}

/** The big photo screens are drawn for one size. When a window gets another size, they are drawn again, once it stands still.
    On a phone only the width counts: the keyboard changes the height, and nothing may jump then. */
const sizeNow = () => (App.device === 'laptop' ? `${App.W}x${App.H}` : String(App.W));
export const useSize = create(() => ({ size: '' }));
export function watchSize() {
  App.measure(isWide());
  useSize.setState({ size: sizeNow() });
  let timer = 0;
  window.addEventListener('resize', () => {
    App.measure(isWide());
    clearTimeout(timer);
    timer = window.setTimeout(() => useSize.setState({ size: sizeNow() }), 250);
  });
}
