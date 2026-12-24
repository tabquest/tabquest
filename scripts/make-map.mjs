// Draws public/map.svg, the contour-line background. Run `pnpm map` after changing the height field.
import fs from 'node:fs';

const W = 1600, H = 1000, S = 20;
const height = (x, y) =>
  Math.sin(x / 210 + 1) * Math.cos(y / 165) +
  0.7 * Math.sin((x + y * 1.4) / 260) +
  0.5 * Math.cos((x * 0.8 - y) / 120 + 2) +
  0.9 * Math.exp(-((x - 1170) ** 2 + (y - 360) ** 2) / 70000);

let d = '';
for (let level = -1.8; level < 2.6; level += 0.27) {
  const segments = [];
  for (let x = 0; x < W; x += S)
    for (let y = 0; y < H; y += S) {
      const c = [[x, y], [x + S, y], [x + S, y + S], [x, y + S]].map(([a, b]) => [a, b, height(a, b) - level]);
      const hit = [];
      for (let k = 0; k < 4; k++) {
        const a = c[k], b = c[(k + 1) % 4];
        if (a[2] < 0 !== b[2] < 0) {
          const t = a[2] / (a[2] - b[2]);
          hit.push(`${(a[0] + t * (b[0] - a[0])).toFixed(1)} ${(a[1] + t * (b[1] - a[1])).toFixed(1)}`);
        }
      }
      for (let k = 0; k + 1 < hit.length; k += 2) segments.push([hit[k], hit[k + 1]]);
    }
  // Join segments that share an end into long lines: far smaller than one path per segment.
  const ends = new Map();
  segments.forEach((s) => s.forEach((p) => ends.set(p, [...(ends.get(p) ?? []), s])));
  const used = new Set();
  const walk = (from) => {
    const line = [];
    for (let p = from; ; ) {
      const s = (ends.get(p) ?? []).find((q) => !used.has(q));
      if (!s) return line;
      used.add(s);
      p = s[0] === p ? s[1] : s[0];
      line.push(p);
    }
  };
  for (const s of segments) {
    if (used.has(s)) continue;
    used.add(s);
    const line = [...walk(s[0]).reverse(), s[0], s[1], ...walk(s[1])];
    d += `M${line.map((p) => p.split(' ').map((n) => Math.round(n * 2) / 2).join(' ')).join('L')}`;
  }
}
fs.writeFileSync(
  'public/map.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><path fill="none" stroke="#000" stroke-width="1.4" stroke-linejoin="round" d="${d}"/></svg>\n`,
);
