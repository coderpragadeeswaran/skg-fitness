/* React on one side, the photo screens on the other. This file hands over: size, theme, name, words and data. */
import { App } from '../stage';
import '../pieces';
import { START, type Choices } from './choices';
import { useStore, daysAway } from './store';
import { watchCursor } from './cursor';
import { watchKeyboard } from './keyboard';
import { watchSize } from './screen';
import { go, type PageName } from './nav';

/** The start-up: css of the themes, fingers, letters. Called once. */
export function startStage() {
  watchSize();
  watchKeyboard();
  watchCursor();
  App.data = { posts: [], done: null, friend: '' };
  App.go = (page: PageName | 'home', o?: { from?: HTMLElement }) => go(page === 'home' ? 'today' : page, '', o?.from ?? null);
  App.onName = (name: string) => useStore.getState().setName(name);

  const tones = Object.keys(App.themes).map((id) => {
    const t = App.kit.tones({ T: App.themes[id].colors });
    return `[data-theme="${id}"]{--lit:${t.lit};--dim:${t.dim}}`;
  });
  const css = document.createElement('style');
  css.textContent = App.themeCss().replaceAll('url(ground/', `url(${import.meta.env.BASE_URL}ground/`) + '\n' + tones.join('');
  document.head.append(css);

  App.fingers(document.body);
  document.fonts.addEventListener('loadingdone', () => App.emit('fonts'));
  applyLook(useStore.getState().choices);
  App.me = useStore.getState().name;
  App.data.back = daysAway(useStore.getState().log) > 3;
}

/** Colours, letters and button style. Praga's letters are the stencil ones; Black and lime V keeps the font of the company. */
export function applyLook(c: Choices) {
  const theme = App.themes[c.theme] ? c.theme : START.theme;
  const t = App.themes[theme];
  const type = t.big ? 'theme' : 'stencil';
  Object.assign(document.documentElement.dataset, { theme, type, scheme: t.scheme });
  if (t.lime) document.documentElement.dataset.lime = t.lime;
  else delete document.documentElement.dataset.lime;
  App.T = { id: theme, ...t, ...t.colors, tempo: t.move.tempo };
  App.state.type = type;
  if (App.state.click !== c.click) {
    App.state.click = c.click;
    App.redressButtons();
  }
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t.colors.bg);
}

/** Waits for the letters (Praga's stencil pair and the one of Black and lime V), but not for ever. */
export async function lettersReady(ms = 2500) {
  const all = ['750 40px F-StickNoBills', '480 16px F-Gemunu', '700 16px F-Gemunu', '800 40px F-Manrope', '500 16px F-Manrope'];
  await Promise.race([Promise.all(all.map((f) => document.fonts.load(f).catch(() => []))), new Promise((ok) => setTimeout(ok, ms))]);
}
App.lettersReady = lettersReady;
/** The page is there with its photos, so a loading screen may open. Not for ever: a slow line shows the page without them. */
App.standing = async (ms = 3000) => {
  const end = performance.now() + ms;
  let pictures: HTMLImageElement[] = [];
  const there = () => {
    pictures = [...document.querySelectorAll<HTMLImageElement>('#stage .pg:not([inert]) img')].slice(0, 6);
    return document.querySelector('#stage .pg') && pictures.every((i) => i.complete);
  };
  while (!there() && performance.now() < end) await new Promise((ok) => setTimeout(ok, 40));
  await Promise.race([Promise.all(pictures.map((i) => i.decode().catch(() => {}))), new Promise((ok) => setTimeout(ok, 400))]);
};
export { App };
