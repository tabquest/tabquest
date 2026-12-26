import { RECORD_KINDS, type RecordKind } from './records';

/** One storage key per record: `quest:<id>`. */
export const recordKey = (kind: RecordKind, id: string): string => `${kind}:${id}`;

export const parseRecordKey = (key: string): { kind: RecordKind; id: string } | null => {
  const separator = key.indexOf(':');
  if (separator < 0) return null;
  const kind = RECORD_KINDS.find((known) => known === key.slice(0, separator));
  return kind ? { kind, id: key.slice(separator + 1) } : null;
};
