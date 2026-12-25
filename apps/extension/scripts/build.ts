// Usage: node scripts/build.ts <chrome|edge|firefox> [outDir]
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';

const BROWSERS = ['chrome', 'edge', 'firefox'];
const FONTS = '../../packages/ui/node_modules/@fontsource-variable';

const readJson = (file: string): Record<string, unknown> => JSON.parse(fs.readFileSync(file, 'utf8'));

const [browser = 'chrome', out = '../../dist'] = process.argv.slice(2);
if (!BROWSERS.includes(browser)) {
  console.error(`Unknown browser "${browser}". Use one of: ${BROWSERS.join(', ')}.`);
  process.exit(1);
}
process.env.TQ_BROWSER = browser; // Read by vite.config.ts.

const outDir = path.resolve(out);
await build({
  mode: 'production',
  build: { outDir, emptyOutDir: true, license: { fileName: 'licenses.md' } },
});
await build({ mode: 'background', build: { outDir } });

// Vite lists the bundled code. Fonts come in through CSS, so add their licences here.
for (const font of fs.readdirSync(FONTS)) {
  const license = fs.readFileSync(path.join(FONTS, font, 'LICENSE'), 'utf8');
  fs.appendFileSync(path.join(outDir, 'licenses.md'), `\n## ${font} (font)\n\n${license}`);
}

const { version } = readJson('package.json');
const manifest = { ...readJson(`manifests/manifest.${browser}.json`), version };
fs.writeFileSync(path.join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

// Firefox rejects _locales without default_locale, and its manifest has plain names.
if (browser === 'firefox') fs.rmSync(path.join(outDir, '_locales'), { recursive: true, force: true });

console.log(`Built TabQuest ${version} for ${browser} in ${path.relative(path.resolve('../..'), outDir)}/`);
