// Usage: node scripts/build.mjs <chrome|edge|firefox> [outDir]
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';

const [browser = 'chrome', out = 'dist'] = process.argv.slice(2);
if (!['chrome', 'edge', 'firefox'].includes(browser)) {
  console.error(`Unknown browser "${browser}". Use chrome, edge or firefox.`);
  process.exit(1);
}
process.env.TQ_BROWSER = browser;

const outDir = path.resolve(out);
await build({ mode: 'production', build: { outDir, emptyOutDir: true } });
await build({ mode: 'background', build: { outDir } });

const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const manifest = { ...read(`manifests/manifest.${browser}.json`), version: read('package.json').version };
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
// Firefox rejects _locales without default_locale, and its manifest has plain names.
if (browser === 'firefox') fs.rmSync(path.join(outDir, '_locales'), { recursive: true, force: true });
console.log(`Built TabQuest ${manifest.version} for ${browser} in ${out}/`);
