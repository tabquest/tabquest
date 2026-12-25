type Rgb = readonly [red: number, green: number, blue: number];

/** A little above the 4.5:1 that WCAG AA asks for. */
const MIN_CONTRAST = 4.6;
const FALLBACK_WASH = 0.8;

const toLinear = (channel: number): number => {
  const value = channel / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};
const luminance = ([red, green, blue]: Rgb): number =>
  0.2126 * toLinear(red) + 0.7152 * toLinear(green) + 0.0722 * toLinear(blue);

const contrast = (a: Rgb, b: Rgb): number => {
  const [first, second] = [luminance(a), luminance(b)];
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
};

const blend = (below: Rgb, above: Rgb, alpha: number): Rgb => {
  const mix = (a: number, b: number) => a * (1 - alpha) + b * alpha;
  return [mix(below[0], above[0]), mix(below[1], above[1]), mix(below[2], above[2])];
};

/** The thinnest layer of `cover` that keeps `ink` readable on every one of `pixels`. */
export const washNeeded = (pixels: Rgb[], cover: Rgb, ink: Rgb): number => {
  for (let alpha = 0.35; alpha < 1; alpha += 0.05)
    if (pixels.every((pixel) => contrast(blend(pixel, cover, alpha), ink) >= MIN_CONTRAST))
      return Number(alpha.toFixed(2));
  return 1;
};

/** Reads `#rrggbb`, and `#rgb`, which the build shortens colours to. */
export const parseHex = (colour: string): Rgb => {
  const digits = colour.trim().slice(1);
  const value = Number.parseInt(digits.length === 3 ? digits.replace(/./g, '$&$&') : digits, 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
};

const readColour = (cssVariable: string): Rgb =>
  parseHex(getComputedStyle(document.documentElement).getPropertyValue(cssVariable));

const samplePixels = async (photo: Blob): Promise<Rgb[] | null> => {
  const [width, height] = [48, 27];
  const thumbnail = await createImageBitmap(photo, { resizeWidth: width, resizeHeight: height });
  const context = new OffscreenCanvas(width, height).getContext('2d');
  if (!context) return null;
  context.drawImage(thumbnail, 0, 0);
  const { data } = context.getImageData(0, 0, width, height);
  return Array.from({ length: width * height }, (_, index): Rgb => {
    const [red = 0, green = 0, blue = 0] = data.subarray(index * 4, index * 4 + 3);
    return [red, green, blue];
  });
};

/** How strongly to cover a photo with the scene's background colour so text stays readable on it. */
export const washFor = async (photo: Blob): Promise<number> => {
  const pixels = await samplePixels(photo).catch(() => null);
  return pixels ? washNeeded(pixels, readColour('--background'), readColour('--foreground')) : FALLBACK_WASH;
};
