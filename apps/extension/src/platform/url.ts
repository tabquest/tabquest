/** Only web pages may be opened or saved. Blocks javascript:, data:, file: and browser pages. */
export const isWebUrl = (url: unknown): url is string => typeof url === 'string' && /^https?:\/\//i.test(url);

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
