// Search text is typed by people: "c++" or "(" must be matched as is, not run as a pattern.
export const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
