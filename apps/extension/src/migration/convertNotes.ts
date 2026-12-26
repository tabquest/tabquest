import type { Note } from '@/storage/records';
import { createIdKeeper, toTags, toText, type V1Reader } from './v1Reader';

export const convertNotes = (reader: V1Reader): Note[] => {
  const keepId = createIdKeeper();
  return reader.readRows('notesManager').map((row, index) => ({
    id: keepId(row, index),
    title: toText(row.heading),
    body: toText(row.content),
    tags: toTags(row.tags),
    kind: row.type === 'snippet' || row.type === 'markdown' ? row.type : 'note',
    pinned: row.starred === true,
    createdAt: reader.toTime(row.timestamp),
    updatedAt: reader.now,
  }));
};
