import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { type BrowserContext, chromium, type Page, type Worker } from '@playwright/test';

/** Everything in storage. Each test reads only the fields it wrote. */
// biome-ignore lint/suspicious/noExplicitAny: these are raw stored values, checked by the test that reads them.
export type StoredItems = Record<string, any>;

const PLACEHOLDER_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><circle cx="32" cy="32" r="28" fill="#345"/></svg>';

const startWebsite = () =>
  http
    .createServer((request, response) => {
      response.setHeader('content-type', 'text/html');
      response.end(`<title>Page ${request.url?.slice(1)}</title>`);
    })
    .listen(0);

/** One throwaway browser profile with the extension loaded. */
export class ExtensionBrowser {
  readonly workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tq-e2e-'));
  /** The same folder before and after an update gives the same extension id. */
  readonly extensionDir = path.join(this.workDir, 'extension');
  /** Errors from every page opened with `openPage`. */
  readonly errors: string[] = [];
  extensionId = '';
  private readonly website = startWebsite();
  private launched: { context: BrowserContext; worker: Worker } | null = null;

  get context(): BrowserContext {
    if (!this.launched) throw new Error('The browser is not running.');
    return this.launched.context;
  }

  get worker(): Worker {
    if (!this.launched) throw new Error('The browser is not running.');
    return this.launched.worker;
  }

  /** An address of a small local website, for tests that need real tabs. */
  siteUrl(page: string): string {
    return `http://localhost:${(this.website.address() as AddressInfo).port}/${page}`;
  }

  /** Copies dist/ in. Optional permissions are granted up front: a test cannot click the browser's prompt. */
  installBuild(version = '2.0.0'): void {
    fs.rmSync(this.extensionDir, { recursive: true, force: true });
    fs.cpSync('../../dist', this.extensionDir, { recursive: true });
    const file = path.join(this.extensionDir, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
    const permissions = [...manifest.permissions, ...manifest.optional_permissions];
    fs.writeFileSync(file, JSON.stringify({ ...manifest, version, permissions, optional_permissions: [] }));
  }

  async launch(): Promise<void> {
    const context = await chromium.launchPersistentContext(path.join(this.workDir, 'profile'), {
      channel: 'chromium',
      headless: true,
      viewport: { width: 1366, height: 768 },
      args: [`--disable-extensions-except=${this.extensionDir}`, `--load-extension=${this.extensionDir}`],
    });
    // No test may depend on, or talk to, the real Google.
    await context.route('https://www.google.com/s2/**', (route) =>
      route.fulfill({ contentType: 'image/svg+xml', body: PLACEHOLDER_ICON }),
    );
    await context.route('https://tabquest.val.run/**', (route) =>
      route.fulfill({
        json: { name: 'Chennai', main: { temp: 302.15 } },
        headers: { 'access-control-allow-origin': '*' },
      }),
    );
    context.setDefaultTimeout(5000);
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    this.launched = { context, worker };
    this.extensionId = new URL(worker.url()).host;
  }

  /** Closes the browser and keeps the profile, so it can be launched again. */
  async close(): Promise<void> {
    await this.launched?.context.close();
    this.launched = null;
  }

  async dispose(): Promise<void> {
    await this.close();
    this.website.close();
    fs.rmSync(this.workDir, { recursive: true, force: true });
  }

  async openPage(): Promise<Page> {
    const page = await this.context.newPage();
    page.on('pageerror', (error) => this.errors.push(error.message));
    page.on('console', (message) => {
      const { url } = message.location();
      if (message.type() === 'error' && !/google\.com|gstatic/.test(url))
        this.errors.push(`${message.text()} ${url}`);
    });
    await page.goto(this.newTabUrl());
    return page;
  }

  newTabUrl(): string {
    return `chrome-extension://${this.extensionId}/index.html`;
  }
}

export const readStorage = (page: Page): Promise<StoredItems> =>
  page.evaluate(() => chrome.storage.local.get(null));

export const writeStorage = (page: Page, items: StoredItems): Promise<void> =>
  page.evaluate((values) => chrome.storage.local.set(values), items);

/** TQ_SHOTS=<folder> also saves a picture at each point that calls this. */
export const takeShot = async (page: Page, name: string): Promise<void> => {
  const folder = process.env.TQ_SHOTS;
  if (folder) await page.screenshot({ path: path.join(folder, `${name}.png`) });
};
