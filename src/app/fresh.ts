/* Phones keep old pages for a while. This looks if there is a newer version and opens it, but never in the middle of a workout. */
declare const __BUILD__: string;

const busy = () => /^#\/(workout|room|ready|group|done|onemove|hello|live)/.test(location.hash);

async function look() {
  if (busy()) return;
  try {
    const answer = await fetch('./version.json?' + Date.now(), { cache: 'no-store' });
    const { build } = (await answer.json()) as { build: string };
    const url = new URL(location.href);
    // already asked for this one: stay, or a slow server would make the page load again and again
    if (build === __BUILD__ || url.searchParams.get('v') === build || busy()) return;
    url.searchParams.set('v', build);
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
}
