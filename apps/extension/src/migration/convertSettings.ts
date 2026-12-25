import { isObject, type UnknownObject } from '@/storage/guards';
import {
  type Accent,
  DEFAULT_LOOK,
  DEFAULT_SETTINGS,
  type DockItem,
  type Palette,
  SEARCH_ENGINES,
  type Settings,
  SOCIAL_NETWORKS,
} from '@/storage/records';
import { createIdKeeper, toText, type V1Reader } from './v1Reader';

/** The closest theme here for each 1.x theme. The rest were the default: near black with green. */
const V1_THEMES: Record<string, { palette: Palette; accent: Accent }> = {
  aurora_borealis: { palette: 'forest', accent: 'cyan' },
  arctic_frost: { palette: 'alpine', accent: 'cyan' },
  cyber_neon: { palette: 'violet', accent: 'pink' },
  velvet_rose: { palette: 'rose', accent: 'rose' },
  ember_glow: { palette: 'ember', accent: 'orange' },
};
const V1_DEFAULT_THEME = { palette: 'graphite', accent: 'green' } as const;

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
  const theme = V1_THEMES[toText(saved?.theme)] ?? V1_DEFAULT_THEME;
  const settings: Settings = {
    ...DEFAULT_SETTINGS,
    // All v1 themes were near-black. Keep people in the dark until they choose.
    scene: 'night',
    accent: theme.accent,
    look: { ...DEFAULT_LOOK, palette: theme.palette },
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
