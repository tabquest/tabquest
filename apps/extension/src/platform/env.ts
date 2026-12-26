const STORE_URLS: Record<typeof __BROWSER__, string> = {
  chrome: import.meta.env.VITE_CHROME_STORE_URL,
  edge: import.meta.env.VITE_EDGE_STORE_URL,
  firefox: import.meta.env.VITE_FIREFOX_STORE_URL,
};

/** Every address of our own, from `.env`. The build stops if one is missing. */
export const env = {
  weatherApiUrl: import.meta.env.VITE_WEATHER_API_URL,
  repositoryUrl: import.meta.env.VITE_REPOSITORY_URL,
  siteIconUrl: import.meta.env.VITE_SITE_ICON_URL,
  storeUrl: STORE_URLS[__BROWSER__],
};
