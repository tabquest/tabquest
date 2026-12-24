import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react-swc';
import { defineConfig } from 'vite';

const browser = process.env.TQ_BROWSER ?? 'chrome';

/** `background` builds the worker as one plain file, which Firefox and Chrome both accept. */
export default defineConfig(({ mode }) => ({
  plugins: mode === 'background' ? [] : [react(), tailwindcss()],
  base: './',
  define: { __BROWSER__: JSON.stringify(browser) },
  build:
    mode === 'background'
      ? {
          emptyOutDir: false,
          copyPublicDir: false,
          lib: { entry: 'src/background/index.ts', formats: ['iife'], name: 'tq', fileName: () => 'background.js' },
        }
      : { modulePreload: { polyfill: false }, rollupOptions: { input: ['index.html', 'popup.html'] } },
}));
