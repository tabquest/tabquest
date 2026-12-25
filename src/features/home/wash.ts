type Rgb = readonly [number, number, number];

const luminance = (c: Rgb) => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

/** The thinnest layer of `cover` that keeps `ink` at 4.6:1 on every one of `pixels`. */
export const washNeeded = (pixels: Rgb[], cover: Rgb, ink: Rgb): number => {
  for (let a = 0.35; a < 1; a += 0.05) {
    const mixed = (p: Rgb) => p.map((v, i) => v * (1 - a) + (cover[i] ?? 0) * a) as unknown as Rgb;
    if (pixels.every((p) => contrast(mixed(p), ink) >= 4.6)) return Number(a.toFixed(2));
  }
  return 1;
};

/** Reads `#rrggbb`, and `#rgb`, which the build shortens colours to. */
export const parseHex = (colour: string): Rgb => {
  const digits = colour.trim().slice(1);
  const v = parseInt(digits.length === 3 ? digits.replace(/./g, '$&$&') : digits, 16);
  return [v >> 16, (v >> 8) & 255, v & 255];
};
const token = (name: string) => parseHex(getComputedStyle(document.documentElement).getPropertyValue(name));

export const washFor = async (photo: Blob): Promise<number> => {
  const [w, h] = [48, 27];
  const small = await createImageBitmap(photo, { resizeWidth: w, resizeHeight: h });
  const ctx = new OffscreenCanvas(w, h).getContext('2d');
  if (!ctx) return 0.8;
  ctx.drawImage(small, 0, 0);
  const { data } = ctx.getImageData(0, 0, w, h);
  const pixels = Array.from({ length: w * h }, (_, i) => [data[i * 4] ?? 0, data[i * 4 + 1] ?? 0, data[i * 4 + 2] ?? 0] as const);
  return washNeeded(pixels, token('--card'), token('--ink'));
};
