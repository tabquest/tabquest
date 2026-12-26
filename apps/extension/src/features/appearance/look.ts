import type { Accent, Font, Look, Palette, Scene, Settings } from '@/storage/records';

type DrawnScene = Exclude<Scene, 'auto'>;

/** public/boot.js has a copy of these hours, because it runs before any module. A test keeps them equal. */
export const sceneAt = (hour: number): DrawnScene => {
  if (hour >= 6 && hour < 17) return 'day';
  return hour >= 17 && hour < 20 ? 'dusk' : 'night';
};

/** What tokens.css builds every colour from. */
interface Hues {
  h: number;
  /** The light on the horizon. */
  glow: number;
  /** 0 is grey, 1 is full colour. */
  c: number;
}

const WARM = 58;

export const PALETTE_HUES: Record<Exclude<Palette, 'custom'>, Hues> = {
  alpine: { h: 245, glow: WARM, c: 1 },
  forest: { h: 168, glow: 92, c: 0.9 },
  ember: { h: 32, glow: 70, c: 1 },
  rose: { h: 355, glow: 48, c: 1 },
  violet: { h: 293, glow: 25, c: 1.1 },
  lagoon: { h: 205, glow: 88, c: 0.95 },
  dune: { h: 72, glow: 45, c: 0.75 },
  graphite: { h: 250, glow: 250, c: 0.08 },
};

export const paletteHues = ({ palette, hue }: Pick<Look, 'palette' | 'hue'>): Hues =>
  palette === 'custom' ? { h: hue, glow: WARM, c: 1 } : PALETTE_HUES[palette];

export const ACCENT_HUES: Record<Exclude<Accent, 'scene' | 'custom'>, number> = {
  cyan: 205,
  green: 155,
  orange: 45,
  rose: 12,
  pink: 325,
};

const accentHue = (accent: Accent, look: Look): number | null => {
  if (accent === 'scene') return null;
  return accent === 'custom' ? look.accentHue : ACCENT_HUES[accent];
};

export const FONT_NAMES: Record<Exclude<Font, 'own'>, { name: string; family: string }> = {
  figtree: { name: 'Figtree', family: '"Figtree Variable"' },
  instrument: { name: 'Instrument Sans', family: '"Instrument Sans Variable"' },
  bricolage: { name: 'Bricolage Grotesque', family: '"Bricolage Grotesque Variable"' },
  outfit: { name: 'Outfit', family: '"Outfit Variable"' },
  nunito: { name: 'Nunito, rounded', family: '"Nunito Variable"' },
  newsreader: { name: 'Newsreader, serif', family: '"Newsreader Variable"' },
  atkinson: { name: 'Atkinson, easy to read', family: '"Atkinson Hyperlegible Next Variable"' },
  mono: { name: 'JetBrains Mono', family: '"JetBrains Mono Variable"' },
  system: { name: 'System font', family: 'system-ui' },
};

/** A typed font name goes into CSS, so quotes and escapes are taken out. */
const fontFamily = (font: Font, ownFont: string): string => {
  if (font !== 'own') return FONT_NAMES[font].family;
  const name = ownFont.replace(/["'\\;{}\n]/g, '').trim();
  return name ? `"${name}"` : FONT_NAMES.figtree.family;
};

const TEXT_SCALE = { normal: 1, large: 1.1, larger: 1.2 };

/** The look as CSS variables for <html>. */
export const lookStyle = ({ accent, look }: Pick<Settings, 'accent' | 'look'>): Record<string, string> => {
  const { h, glow, c } = paletteHues(look);
  const ownAccent = accentHue(accent, look);
  return {
    '--h': String(h),
    '--glow': String(glow),
    '--c': String(c),
    // Empty removes it, and the stylesheet picks one for the scene.
    '--accent-h': ownAccent === null ? '' : String(ownAccent),
    '--accent-c': ownAccent === null ? '' : '1',
    '--font-text': fontFamily(look.font, look.ownFont),
    '--font-heading': fontFamily(look.headingFont === 'same' ? look.font : look.headingFont, look.ownFont),
    '--text-scale': String(TEXT_SCALE[look.textSize]),
  };
};

/** Also leaves a copy for public/boot.js, which draws the first frame before storage can be read. */
export const applyLook = (settings: Settings, hour = new Date().getHours()): void => {
  const { dataset, style } = document.documentElement;
  const { scene, look } = settings;
  const variables = lookStyle(settings);
  const data = { glass: look.glass, corners: look.corners };
  Object.assign(dataset, { ...data, scene: scene === 'auto' ? sceneAt(hour) : scene });
  for (const [name, value] of Object.entries(variables)) style.setProperty(name, value);
  try {
    localStorage.setItem('tq2:scene', scene);
    localStorage.setItem('tq2:look', JSON.stringify({ data, style: variables }));
  } catch {
    // Only a first-paint hint. The page works without it.
  }
};
