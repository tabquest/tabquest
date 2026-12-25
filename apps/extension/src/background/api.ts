export type ExtensionApi = typeof chrome;

/** Firefox (manifest v2) calls the toolbar button `browserAction`. */
export const toolbarButton = (api: ExtensionApi): typeof chrome.action =>
  api.action ?? (api as unknown as { browserAction: typeof chrome.action }).browserAction;
