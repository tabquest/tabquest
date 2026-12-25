const toHaystack = (fields: string[]) => fields.join('\n').toLowerCase();

/** True when every typed word appears somewhere in the fields. */
export const matchesAllWords = (query: string, fields: string[]): boolean => {
  const haystack = toHaystack(fields);
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
};

/** True when the typed text appears as it is. An empty query matches everything. */
export const containsText = (query: string, fields: string[]): boolean =>
  toHaystack(fields).includes(query.trim().toLowerCase());
