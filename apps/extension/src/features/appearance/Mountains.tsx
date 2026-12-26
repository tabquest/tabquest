import { HEIGHT, RIDGES, WIDTH } from './ridges';

const STARS = Array.from({ length: 84 }, (_, index) => ({
  x: (index * 367) % WIDTH,
  y: (index * index * 139) % 330,
  r: index % 7 ? 0.8 : 1.2,
}));

/** The mountains from the logo, in the colours of the theme. Each range fades into the mist below it. */
export const Mountains = () => (
  // biome-ignore lint/a11y/noSvgWithoutTitle: decoration inside an aria-hidden box.
  <svg className="size-full" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMax slice">
    <defs>
      {RIDGES.map((path, index) => (
        <linearGradient key={path} id={`ridge-${index}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.05" stopColor={`var(--ridge-${index + 1})`} />
          <stop
            offset="1"
            stopColor={`color-mix(in oklab, var(--ridge-${index + 1}), var(--mist) ${64 - index * 14}%)`}
          />
        </linearGradient>
      ))}
    </defs>
    <g fill="var(--snow)" style={{ opacity: 'var(--stars)' }}>
      {STARS.map(({ x, y, r }) => (
        <circle key={x} cx={x} cy={y} r={r} opacity={0.32 - y / 1300} />
      ))}
    </g>
    {RIDGES.map((path, index) => (
      <path key={path} d={path} fill={`url(#ridge-${index})`} />
    ))}
  </svg>
);
