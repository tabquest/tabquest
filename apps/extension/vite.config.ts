import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react-swc';
import { type BuildEnvironmentOptions, defineConfig, loadEnv } from 'vite';

const browser = process.env.TQ_BROWSER ?? 'chrome';

const REQUIRED_URLS = [
  'VITE_WEATHER_API_URL',
  'VITE_REPOSITORY_URL',
  'VITE_SITE_ICON_URL',
  'VITE_CHROME_STORE_URL',
  'VITE_EDGE_STORE_URL',
  'VITE_FIREFOX_STORE_URL',
];

/** A missing address would only show up as a dead button in the store build, so stop here instead. */
const checkEnv = (mode: string) => {
  const env = loadEnv(mode, import.meta.dirname);
  const broken = REQUIRED_URLS.filter((name) => !URL.canParse(env[name] ?? ''));
  if (broken.length) throw new Error(`Not a web address in apps/extension/.env: ${broken.join(', ')}`);
};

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
  checkEnv(mode);
  const isBackground = mode === 'background';
  return {
    plugins: isBackground ? [] : [react(), tailwindcss()],
    base: './',
    define: { __BROWSER__: JSON.stringify(browser) },
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    build: isBackground ? background : pages,
  };
});
