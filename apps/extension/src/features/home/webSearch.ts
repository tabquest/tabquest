import { ext } from '@/platform/browser';
import type { SearchEngine } from '@/storage/records';

const SEARCH_URLS: Record<SearchEngine, string> = {
  Google: 'https://www.google.com/search?q=',
  DuckDuckGo: 'https://duckduckgo.com/?q=',
  Bing: 'https://www.bing.com/search?q=',
};

/** Chrome's store rules require its own default engine. Elsewhere the person picks one in Settings. */
export const USES_BROWSER_ENGINE = __BROWSER__ === 'chrome';

const looksLikeAddress = (text: string): boolean =>
  /^(https?:\/\/\S+|[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?)$/i.test(text) && !/^\d+(\.\d+)?$/.test(text);

/** What pressing Enter on `query` will do. */
export const describeWebSearch = (query: string, engine: SearchEngine): string => {
  if (looksLikeAddress(query)) return `Go to ${query}`;
  return USES_BROWSER_ENGINE ? `Search the web for “${query}”` : `Search ${engine} for “${query}”`;
};

/** Opens an address, or searches for anything else. */
export const openOrSearch = async (query: string, engine: SearchEngine): Promise<void> => {
  if (looksLikeAddress(query)) location.assign(/^https?:/i.test(query) ? query : `https://${query}`);
  else if (USES_BROWSER_ENGINE && ext?.search?.query)
    await ext.search.query({ text: query, disposition: 'CURRENT_TAB' });
  else location.assign(SEARCH_URLS[engine] + encodeURIComponent(query));
};

export const searchYouTube = (query: string): void =>
  location.assign(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`);
