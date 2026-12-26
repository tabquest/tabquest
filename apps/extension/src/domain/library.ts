import type { Decide } from '@/storage/database';
import { newRecordBase } from '@/storage/identity';
import type { Link, Note } from '@/storage/records';

export const parseTags = (text: string): string[] =>
  text
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);

export const formatTags = (tags: string[]): string[] => tags.map((tag) => `#${tag}`);

export type LinkFields = Pick<Link, 'url' | 'title' | 'tags' | 'collectionId'>;

/** Adds a bookmark, or saves edits to `existing` on top of its stored copy. */
export const saveLink =
  (existing: Link | null, fields: LinkFields): Decide =>
  (state) => {
    const wanted = fields.collectionId;
    const stored = existing && state.link[existing.id]?.collectionId;
    // The collection may have been deleted in another tab. One that is damaged is kept, in case it comes back.
    const collectionId = wanted && (wanted === stored || state.collection[wanted]) ? wanted : null;
    const link = existing
      ? { ...existing, ...state.link[existing.id] }
      : { ...newRecordBase(), pinned: false };
    return { put: { link: [{ ...link, ...fields, collectionId }] } };
  };

export const toggleLinkStar =
  (id: string): Decide =>
  (state) => {
    const link = state.link[id];
    return link ? { put: { link: [{ ...link, pinned: !link.pinned }] } } : null;
  };

export type NoteFields = Pick<Note, 'title' | 'body' | 'tags' | 'kind'>;

/** Adds a note, or saves edits to `existing` on top of its stored copy. */
export const saveNote =
  (existing: Note | null, fields: NoteFields): Decide =>
  (state) => {
    const note = existing
      ? { ...existing, ...state.note[existing.id] }
      : { ...newRecordBase(), pinned: false };
    return { put: { note: [{ ...note, ...fields }] } };
  };

export const toggleNoteStar =
  (id: string): Decide =>
  (state) => {
    const note = state.note[id];
    return note ? { put: { note: [{ ...note, pinned: !note.pinned }] } } : null;
  };
