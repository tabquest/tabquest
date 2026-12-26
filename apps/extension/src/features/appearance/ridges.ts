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

/** The foreground trees share one silhouette, so the browser draws just one path per ridge. */
const treeline = (heights: number[], seed: number, height: number) => {
  const random = makeRandom(seed);
  const line = roughen(heights, 5, 0.24, seed);
  const width = WIDTH / (line.length - 1);
  const points = line.map((y, index) => {
    const x = index * width;
    const size = height * (0.2 + random() ** 2) * (0.35 + Math.abs(x / WIDTH - 0.5) * 1.5);
    const half = size * 0.16;
    const point = (across: number, up: number) =>
      `${Math.round(x + across * half)} ${Math.round(y - up * size)}`;
    return [
      point(-1, 0),
      point(-0.46, 0.39),
      point(-0.72, 0.34),
      point(-0.26, 0.69),
      point(-0.43, 0.62),
      point(0, 1),
      point(0.57, 0.52),
      point(0.29, 0.6),
      point(0.81, 0.24),
      point(0.46, 0.31),
      point(1, 0),
    ].join('L');
  });
  return `M${points.join('L')}V${HEIGHT}H0Z`;
};

/** The valley opens in the middle so the dock has a quiet backdrop. */
export const RIDGES = [
  ridgePath([510, 393, 462, 530, 475, 490, 544, 397, 471, 466], 11, 0.5),
  ridgePath([556, 487, 568, 624, 475, 381, 554, 530, 431, 524], 29, 0.62),
  ridgePath([538, 610, 634, 697, 666, 620, 673, 611, 599, 505], 47, 0.24),
  treeline([665, 697, 747, 720, 768, 735, 704, 660, 667], 83, 29),
  treeline([684, 766, 806, 849, 878, 841, 812, 795, 710], 131, 70),
];
