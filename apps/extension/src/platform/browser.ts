/** The WebExtension API, or undefined when running under `pnpm dev`. */
type ExtensionApi = typeof chrome;
const globals = globalThis as { browser?: ExtensionApi; chrome?: ExtensionApi };

const findApi = (): ExtensionApi | undefined => {
  // Firefox only returns promises from `browser.*`, so prefer it.
  if (globals.browser?.runtime?.id) return globals.browser;
  if (globals.chrome?.runtime?.id) return globals.chrome;
  return undefined;
};
export const ext = findApi();

export const appVersion = (): string => ext?.runtime.getManifest().version ?? 'dev';

/** Must be called straight from a click, before any await. */
export const askPermission = async (permission: 'tabs' | 'bookmarks'): Promise<boolean> =>
  (await ext?.permissions.request({ permissions: [permission] })) ?? false;
