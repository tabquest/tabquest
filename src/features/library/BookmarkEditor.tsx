import { type SubmitEvent, useState } from 'react';
import { applyChange } from '@/actions/applyChange';
import { parseTags, saveLink } from '@/domain/library';
import { hostOf, toWebUrl } from '@/platform/url';
import type { Link } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { Button } from '@/ui/Button';
import { Dialog } from '@/ui/Dialog';
import { Field } from '@/ui/Field';
import { Input, Select } from '@/ui/inputs';
import { showToast } from '@/ui/toastStore';

export interface BookmarkEditorProps {
  /** null adds a new bookmark. */
  link: Link | null;
  /** Where a new bookmark goes unless the person picks another collection. */
  startCollectionId: string | null;
  onClose: () => void;
}

export const BookmarkEditor = ({ link, startCollectionId, onClose }: BookmarkEditorProps) => {
  const collections = Object.values(useAppState().collection);
  const [address, setAddress] = useState(link?.url ?? '');
  const [title, setTitle] = useState(link?.title ?? '');
  const [tags, setTags] = useState(link?.tags.join(', ') ?? '');
  const [collectionId, setCollectionId] = useState(link ? link.collectionId : startCollectionId);

  const save = async (event: SubmitEvent) => {
    event.preventDefault();
    const url = toWebUrl(address);
    if (!url) return showToast('That is not a web address.');
    const fields = { url, title: title.trim() || hostOf(url), tags: parseTags(tags), collectionId };
    if (await applyChange(saveLink(link, fields))) onClose();
  };
  return (
    <Dialog title={link ? 'Edit bookmark' : 'Add bookmark'} onClose={onClose}>
      <form className="grid gap-4" onSubmit={(event) => void save(event)}>
        <Field label="Address">
          {(id) => (
            <Input
              id={id}
              autoFocus
              required
              value={address}
              placeholder="example.com"
              onChange={(event) => setAddress(event.target.value)}
            />
          )}
        </Field>
        <Field label="Title" hint="Optional">
          {(id) => <Input id={id} value={title} onChange={(event) => setTitle(event.target.value)} />}
        </Field>
        <Field label="Collection">
          {(id) => (
            <Select
              id={id}
              value={collectionId ?? ''}
              onChange={(event) => setCollectionId(event.target.value || null)}
            >
              <option value="">Unsorted</option>
              {collections.map((collection) => (
                <option key={collection.id} value={collection.id}>
                  {collection.title}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Tags" hint="Optional, separated by commas">
          {(id) => <Input id={id} value={tags} onChange={(event) => setTags(event.target.value)} />}
        </Field>
        <Button type="submit" look="main">
          Save
        </Button>
      </form>
    </Dialog>
  );
};
