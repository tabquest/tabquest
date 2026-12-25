/** The wallpaper's size. It is scaled to fill any window. */
export const WIDTH = 1600;
export const HEIGHT = 900;

/** Always the same numbers for the same seed, so the mountains never change between two tabs. */
const makeRandom = (seed: number) => () => {
  seed = (seed * 16_807) % 2_147_483_647;
  return seed / 2_147_483_647;
};

/** Splits every stretch in two and moves the middle a little, over and over, which is how rock looks rough. */
const roughen = (heights: number[], rounds: number, roughness: number, seed: number): number[] => {
  const random = makeRandom(seed);
  let line = heights;
  for (let round = 0; round < rounds; round++) {
    const stretch = WIDTH / (line.length - 1);
    line = line.flatMap((height, index) => {
      const next = line[index + 1];
      if (next === undefined) return [height];
      return [height, (height + next) / 2 + (random() - 0.5) * stretch * roughness];
    });
  }
  return line;
};

/** A mountain range as an SVG path. `heights` are its rough shape from left to right, counted from the top. */
export const ridgePath = (heights: number[], seed: number, roughness = 0.42): string => {
  const line = roughen(heights, 5, roughness, seed);
  const points = line.map(
    (y, index) => `${Math.round((index * WIDTH) / (line.length - 1))} ${Math.round(y)}`,
  );
  return `M${points.join('L')}V${HEIGHT}H0Z`;
};

/** Far to near. */
export const RIDGES = [
  ridgePath([560, 470, 540, 420, 500, 440, 530, 400, 500, 450], 11),
  ridgePath([610, 560, 480, 590, 430, 260, 420, 560, 500, 570], 29, 0.5),
  ridgePath([590, 650, 620, 690, 640, 610, 690, 600, 540, 610], 47),
  ridgePath([700, 640, 730, 760, 720, 770, 740, 700, 720, 640], 83),
  ridgePath([780, 810, 840, 800, 850, 860, 830, 850, 800, 770], 131, 0.3),
];
