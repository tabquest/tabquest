/// <reference types="vite/client" />
declare const __BROWSER__: 'chrome' | 'edge' | 'firefox';

/** Set in `.env`. vite.config.ts checks that each one is a web address. */
interface ImportMetaEnv {
  readonly VITE_WEATHER_API_URL: string;
  readonly VITE_REPOSITORY_URL: string;
  readonly VITE_SITE_ICON_URL: string;
  readonly VITE_CHROME_STORE_URL: string;
  readonly VITE_EDGE_STORE_URL: string;
  readonly VITE_FIREFOX_STORE_URL: string;
}
