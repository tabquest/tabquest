import type { RecordBase } from './records';

export const newId = (): string => crypto.randomUUID();

export const newRecordBase = (): RecordBase => {
  const now = Date.now();
  return { id: newId(), createdAt: now, updatedAt: now };
};
