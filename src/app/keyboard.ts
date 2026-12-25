/* The keyboard of a phone. Android makes the page shorter, an iPhone leaves it as it is and pushes it up. Either way a field could end out of sight.
   So while somebody types, the app takes exactly the part of the screen that is left (css: html.keys, --seen, --up), and the field stands in it. */
import { App } from '../stage/app';

const KEYBOARD = 120; // px that are gone: that is a keyboard, not only the address line of the browser
const FIELDS = 'input:not([type=file]):not([type=time]), textarea';
const typesIn = (el: Element | null) => (el?.matches(FIELDS) ? (el as HTMLElement) : null);

export function watchKeyboard() {
  const root = document.documentElement;
  const view = window.visualViewport;
  const seen = () => Math.round(view ? view.height : window.innerHeight);
  let tall = seen(); // the height without a keyboard
  let wide = window.innerWidth;
  let field: HTMLElement | null = null; // the last one that was tapped
  let top = 0; // where it stood in the last frame
  let glide: Animation | undefined;

  const follow = () => {
    if (!field?.isConnected) return void (field = null);
    top = field.getBoundingClientRect().top;
    requestAnimationFrame(follow);
  };
  const fit = () => {
    if (view && view.scale > 1.01) return; // somebody looks closer with two fingers
    const height = seen();
    const was = root.classList.contains('keys');
    if (window.innerWidth !== wide || (!was && !typesIn(document.activeElement))) tall = height;
    wide = window.innerWidth;
    const open = tall - height > KEYBOARD;
    if (open) App.H = tall; // photos are drawn for the whole screen, also now
    if (!open && !was) return;
    if (window.scrollY) window.scrollTo(0, 0);
    root.classList.toggle('keys', open);
    root.style.setProperty('--seen', height + 'px');
    root.style.setProperty('--up', Math.round(view?.offsetTop ?? 0) + 'px');
    if (field) stay(field, height);
  };
  /** No jump: in the questions the field glides to its new place. On other pages the page scrolls until it is in sight. */
  const stay = (el: HTMLElement, height: number) => {
    const low = el.closest('.ask-low');
    glide?.cancel();
    const now = el.getBoundingClientRect();
    if (low) {
      if (Math.abs(top - now.top) > 3 && !App.reduced) glide = low.animate([{ transform: `translateY(${top - now.top}px)` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
      return;
    }
    if (el !== document.activeElement) return;
    const from = view?.offsetTop ?? 0;
    const below = now.bottom + 56 - from - height;
    const above = now.top - 64 - from; // 56 px for the line below it, 64 for the one above
    const page = [...document.querySelectorAll<HTMLElement>('.pg:not([inert]), .pg:not([inert]) .one')].filter((p) => p.contains(el) && p.scrollHeight > p.clientHeight).pop();
    if (page) page.scrollTop += below > 0 ? below : Math.min(0, above);
  };
  // an iPhone does not tell every step, so it is looked at again when the keyboard has arrived
  const soon = () => [0, 120, 350, 700].forEach((ms) => setTimeout(fit, ms));

  document.addEventListener('focusin', (e) => {
    const el = typesIn(e.target as Element);
    if (!el) return;
    if (!field) requestAnimationFrame(follow);
    field = el;
    top = el.getBoundingClientRect().top;
    soon();
  });
  document.addEventListener('focusout', soon);
  window.addEventListener('resize', fit);
  view?.addEventListener('resize', fit);
  view?.addEventListener('scroll', fit);
}
