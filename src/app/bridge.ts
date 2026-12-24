/* React on one side, the photo screens on the other. This file hands over: size, theme, name, words and data. */
import { App } from '../stage';
import '../pieces';
import { PERSON_VIEW, type Choices } from './choices';
import { SAMPLES } from './people';
import { useStore, daysAway } from './store';
import { go, type PageName } from './nav';

/** The start-up: css of the themes, fingers, letters. Called once. */
export function startStage() {
  App.measure();
  App.state.person = PERSON_VIEW;
  App.data = { people: SAMPLES, posts: App.lines.posts, session: { time: '10' }, done: null, friend: SAMPLES[0].name };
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

/** Colours, letters and button style. Praga's letters are the stencil ones; the black and lime theme keeps the company's own font. */
export function applyLook(c: Choices) {
  const theme = App.themes[c.theme] ? c.theme : 'cinema';
  const type = theme === 'skg' ? 'theme' : 'stencil';
  const t = App.themes[theme];
  Object.assign(document.documentElement.dataset, { theme, type, scheme: t.scheme, photo: 'own' });
  App.T = { id: theme, ...t, ...t.colors, tempo: t.move.tempo };
  App.state.type = type;
  if (App.state.click !== c.click) {
    App.state.click = c.click;
    App.redressButtons();
  }
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t.colors.bg);
}

/** Waits for the big letters, but not for ever. */
export async function lettersReady(ms = 1500) {
  const look = getComputedStyle(document.documentElement);
  const load = (family: string, weight: string) => document.fonts.load(`${weight} 40px ${look.getPropertyValue(family)}`).catch(() => []);
  await Promise.race([Promise.all([load('--d', look.getPropertyValue('--d-w')), load('--t', look.getPropertyValue('--t-w'))]), new Promise((ok) => setTimeout(ok, ms))]);
  App.emit('fonts');
}
export { App };
