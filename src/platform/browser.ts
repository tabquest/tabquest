/** The WebExtension API, or undefined when running under `pnpm dev`. */
type Api = typeof chrome;
const g = globalThis as { browser?: Api; chrome?: Api };

// Firefox only returns promises from `browser.*`, so prefer it.
export const ext: Api | undefined = g.browser?.runtime?.id
  ? g.browser
  : g.chrome?.runtime?.id
    ? g.chrome
    : undefined;

export const appVersion = (): string => ext?.runtime.getManifest().version ?? 'dev';

/** Only web pages may be opened or parked. Blocks javascript:, data:, file: and browser pages. */
export const isWebUrl = (url: unknown): url is string =>
  typeof url === 'string' && /^https?:\/\//i.test(url);

export const hostOf = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

/** Adds https:// to a bare address. Returns null if it still is not a web address. */
export const toWebUrl = (input: string): string | null => {
  const text = input.trim();
  if (!text) return null;
  const url = /^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`;
  try {
    return isWebUrl(new URL(url).href) ? url : null;
  } catch {
    return null;
  }
};

/** Must be called straight from a click, before any await. */
export const askPermission = async (permission: 'tabs' | 'bookmarks'): Promise<boolean> =>
  (await ext?.permissions.request({ permissions: [permission] })) ?? false;
