import { isObject, type UnknownObject } from '@/storage/guards';
import {
  type Accent,
  DEFAULT_SETTINGS,
  type DockItem,
  SEARCH_ENGINES,
  type Settings,
  SOCIAL_NETWORKS,
} from '@/storage/records';
import { createIdKeeper, toText, type V1Reader } from './v1Reader';

/** Colour themes of 1.x that map to a colour here. The rest were the default green. */
const THEME_ACCENTS: Record<string, Accent> = {
  aurora_borealis: 'cyan',
  arctic_frost: 'cyan',
  cyber_neon: 'pink',
  velvet_rose: 'rose',
  ember_glow: 'orange',
};

/** The favourites v1 showed to people who never opened Settings. */
const V1_DEFAULT_FAVOURITES = [
  { url: 'https://www.notion.com', name: 'Notion' },
  { url: 'https://www.eraser.io', name: 'Eraser' },
  { url: 'https://www.netflix.com', name: 'Netflix' },
  { url: 'https://youtube.com', name: 'YouTube' },
  { url: 'https://chatgpt.com', name: 'ChatGPT' },
  { url: 'https://www.primevideo.com/region/eu/storefront', name: 'Prime' },
];

/** Links v1 filled in itself. They say nothing about the person. */
const V1_DEFAULT_SOCIALS = new Set([
  'https://www.linkedin.com/',
  'https://github.com/tabquest',
  'https://www.instagram.com',
]);

const convertFavourites = (reader: V1Reader, saved: UnknownObject | null): DockItem[] => {
  const rows: UnknownObject[] =
    saved && 'bookmarks' in saved ? reader.toRows('settings', saved.bookmarks) : V1_DEFAULT_FAVOURITES;
  const keepId = createIdKeeper();
  return rows.flatMap((row, rank): DockItem[] => {
    const url = toText(row.url);
    if (!url) {
      reader.skipped++;
      return [];
    }
    // v1 favourites had no ids.
    const id = keepId({}, rank);
    return [{ id, url, name: toText(row.name) || url, rank, createdAt: reader.now, updatedAt: reader.now }];
  });
};

const convertSocials = (saved: UnknownObject | null): Settings['profile']['socials'] => {
  const v1Socials = isObject(saved?.socialProfiles) ? saved.socialProfiles : {};
  const socials: Settings['profile']['socials'] = {};
  for (const network of SOCIAL_NETWORKS) {
    const url = toText(v1Socials[network]).trim();
    if (url && !V1_DEFAULT_SOCIALS.has(url)) socials[network] = url;
  }
  return socials;
};

/** Settings and favourites shared one v1 key, so they are converted together. */
export const convertSettings = (
  reader: V1Reader,
  viewMode: string | undefined,
): { settings: Settings; dock: DockItem[] } => {
  const saved = reader.readObject('settings');
  const dock = convertFavourites(reader, saved);
  const name = toText(saved?.userName);
  const role = toText(saved?.userRole);
  const profile = {
    role: role === 'developer' ? '' : role,
    site: toText(saved?.userPortfolioUrl),
    socials: convertSocials(saved),
  };
  const settings: Settings = {
    ...DEFAULT_SETTINGS,
    // All v1 themes were near-black. Keep people in the dark until they choose.
    scene: 'night',
    accent: THEME_ACCENTS[toText(saved?.theme)] ?? 'scene',
    name: name === 'user_name' ? '' : name,
    engine:
      SEARCH_ENGINES.find((engine) => engine === toText(saved?.searchEngine)) ?? DEFAULT_SETTINGS.engine,
    city: toText(saved?.weatherLocation),
    use12Hour: saved?.use12Hour === true,
    showSeconds: saved ? saved.hideSeconds !== true : true,
    showProgress: true,
    showProfile: Boolean(profile.role || profile.site || Object.keys(profile.socials).length),
    siteIcons: true,
    linkView: viewMode === 'grid' ? 'grid' : 'list',
    profile,
  };
  return { settings, dock };
};
