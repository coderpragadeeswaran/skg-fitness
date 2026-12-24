import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// where the app lives. Vercel tells its own address while it builds.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = vercel ? `https://${vercel}/` : 'https://coderpragadeeswaran.github.io/skg-fitness/';

/** Every build gets a number. The app knows its own, version.json has the newest one (src/app/fresh.ts compares them). */
const build = Date.now().toString(36);
const number: Plugin = {
  name: 'build-number',
  transformIndexHtml: (html) => html.replaceAll('%SITE%', site),
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build }) });
  },
};

// base './' = the built app works in any folder, also without its own domain
export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(build) },
  plugins: [react(), number],
  build: { target: 'es2022', assetsInlineLimit: 0 },
});
