// Shared by the browser checks: one throwaway profile with the extension loaded.
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.env.TQ_SHOTS;

export const setup = () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'tq-e2e-'));
  const extDir = path.join(work, 'ext'); // Same folder before and after an update = same extension id.
  const web = http.createServer((q, r) => r.setHeader('content-type', 'text/html').end(`<title>Page ${q.url.slice(1)}</title>`)).listen(0);
  const t = {
    work,
    extDir,
    errors: [],
    site: () => `http://localhost:${web.address().port}`,
    ctx: null,
    worker: null,
    id: '',
    /** Optional permissions are granted up front: a test cannot click the browser's prompt. */
    install(version = '2.0.0') {
      fs.rmSync(extDir, { recursive: true, force: true });
      fs.cpSync('dist', extDir, { recursive: true });
      const file = path.join(extDir, 'manifest.json');
      const m = JSON.parse(fs.readFileSync(file));
      fs.writeFileSync(file, JSON.stringify({ ...m, version, permissions: [...m.permissions, ...m.optional_permissions], optional_permissions: [] }));
    },
    async launch() {
      t.ctx = await chromium.launchPersistentContext(path.join(work, 'profile'), {
        channel: 'chromium',
        headless: true,
        viewport: { width: 1366, height: 768 },
        args: [`--disable-extensions-except=${extDir}`, `--load-extension=${extDir}`],
      });
      // No test may depend on, or talk to, the real Google.
      await t.ctx.route('https://www.google.com/s2/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><circle cx="32" cy="32" r="28" fill="#345"/></svg>' }));
      t.ctx.setDefaultTimeout(5000);
      t.worker = t.ctx.serviceWorkers()[0] ?? (await t.ctx.waitForEvent('serviceworker'));
      t.id = new URL(t.worker.url()).host;
    },
    async open(file = 'index.html') {
      const page = await t.ctx.newPage();
      page.on('pageerror', (e) => t.errors.push(e.message));
      page.on('console', (m) => m.type() === 'error' && !/google\.com|gstatic/.test(m.location().url) && t.errors.push(`${m.text()} ${m.location().url}`));
      await page.goto(`chrome-extension://${t.id}/${file}`);
      return page;
    },
    shot: async (page, name) => shots && page.screenshot({ path: path.join(shots, `${name}.png`) }),
    async step(name, run) {
      try {
        await run();
        console.log(`ok   ${name}`);
      } catch (e) {
        process.exitCode = 1;
        console.log(`FAIL ${name}\n     ${String(e.message).split('\n').slice(0, 6).join('\n     ')}`);
        const last = t.ctx?.pages().at(-1);
        if (last) await t.shot(last, 'failure').catch(() => {});
      }
    },
    async stop() {
      await t.ctx?.close().catch(() => {});
      web.close();
      fs.rmSync(work, { recursive: true, force: true });
    },
  };
  return t;
};
export const stored = (page) => page.evaluate(() => chrome.storage.local.get(null));
