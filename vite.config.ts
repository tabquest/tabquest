import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react-swc';
import { type BuildEnvironmentOptions, defineConfig } from 'vite';

const browser = process.env.TQ_BROWSER ?? 'chrome';

const pages: BuildEnvironmentOptions = {
  modulePreload: { polyfill: false },
  rolldownOptions: { input: ['index.html', 'popup.html'] },
};

/** The worker is one plain file, which Firefox and Chrome both accept. */
const background: BuildEnvironmentOptions = {
  emptyOutDir: false,
  copyPublicDir: false,
  lib: {
    entry: 'src/background/index.ts',
    formats: ['iife'],
    name: 'tabquestBackground',
    fileName: () => 'background.js',
  },
};

export default defineConfig(({ mode }) => {
  const isBackground = mode === 'background';
  return {
    plugins: isBackground ? [] : [react(), tailwindcss()],
    base: './',
    define: { __BROWSER__: JSON.stringify(browser) },
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    build: isBackground ? background : pages,
  };
});
