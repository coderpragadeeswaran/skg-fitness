/* Phones keep old pages for a while, and a laptop keeps a tab open for days. This looks if there is a newer version and opens it, but never in the
   middle of something. In the laptop view it runs in the page around the drawn phone: then the page inside the phone counts, and both get the new version. */
declare const __BUILD__: string;

const app = () => document.querySelector('iframe')?.contentWindow ?? window;
const busy = () => /^#\/(workout|room|ready|start|group|done|onemove|hello|live|streak)/.test(app().location.hash) || /^(INPUT|TEXTAREA)$/.test(app().document.activeElement?.tagName ?? '');
const EVERY = 5 * 60_000; // ms between two looks in a tab that stays open

async function look() {
  if (busy()) return;
  try {
    const answer = await fetch('./version.json?' + Date.now(), { cache: 'no-store' });
    const { build } = (await answer.json()) as { build: string };
    const url = new URL(location.href);
    // already asked for this one: stay, or a slow server would make the page load again and again
    if (build === __BUILD__ || url.searchParams.get('v') === build || busy()) return;
    url.searchParams.set('v', build);
    url.hash = app().location.hash; // the same page again
    location.replace(url);
  } catch {
    // no internet: the version that is here keeps working
  }
}

export function stayFresh() {
  void look();
  window.addEventListener('vite:preloadError', () => void look()); // a part of an old version is gone from the server
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void look();
  });
  // nobody loses the page they are reading: by itself it only changes on the start page and on Today
  setInterval(() => /^(#\/(landing|today)?)?$/.test(app().location.hash) && void look(), EVERY);
}
