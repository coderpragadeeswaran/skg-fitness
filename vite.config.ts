import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { NAME } from './src/app/name.ts';

// where the app lives. Vercel tells its own address while it builds.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = vercel ? `https://${vercel}/` : 'https://coderpragadeeswaran.github.io/skg-fitness/';

/** For the home screen of a phone. */
const manifest = {
  name: NAME,
  short_name: NAME,
  start_url: './',
  display: 'standalone',
  background_color: '#0e0e0f',
  theme_color: '#0e0e0f',
  icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }],
};

/** Every build gets a number. The app knows its own, version.json has the newest one (src/app/fresh.ts compares them). */
const build = Date.now().toString(36);
const atBuild: Plugin = {
  name: 'name-and-number',
  transformIndexHtml: (html) => html.replaceAll('%SITE%', site).replaceAll('%NAME%', NAME),
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build }) });
    this.emitFile({ type: 'asset', fileName: 'app.webmanifest', source: JSON.stringify(manifest) });
  },
};

// base './' = the built app works in any folder, also without its own domain
export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(build) },
  plugins: [react(), atBuild],
  build: { target: 'es2022', assetsInlineLimit: 0 },
});
