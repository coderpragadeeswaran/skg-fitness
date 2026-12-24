import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' = the built app works in any folder, also without its own domain
export default defineConfig({ base: './', plugins: [react()], build: { target: 'es2022', assetsInlineLimit: 0 } });
