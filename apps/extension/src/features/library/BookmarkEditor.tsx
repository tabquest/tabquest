import { Button } from '@tabquest/ui/button';
import { Field } from '@tabquest/ui/field';
import { Input, NativeSelect } from '@tabquest/ui/input';
import { type SubmitEvent, useState } from 'react';
import { applyChange } from '@/actions/applyChange';
import { parseTags, saveLink } from '@/domain/library';
import { hostOf, toWebUrl } from '@/platform/url';
import type { Link } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { Dialog } from '@/ui/Dialog';
import { showToast } from '@/ui/toastStore';
import { useSingleSave } from '@/ui/useSingleSave';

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

  const once = useSingleSave();
  const save = async (event: SubmitEvent) => {
    event.preventDefault();
    const url = toWebUrl(address);
    if (!url) return showToast('That is not a web address.');
    const fields = { url, title: title.trim() || hostOf(url), tags: parseTags(tags), collectionId };
    await once(async () => {
      if (await applyChange(saveLink(link, fields))) onClose();
    });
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
            <NativeSelect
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
            </NativeSelect>
          )}
        </Field>
        <Field label="Tags" hint="Optional, separated by commas">
          {(id) => <Input id={id} value={tags} onChange={(event) => setTags(event.target.value)} />}
        </Field>
        <Button type="submit" variant="default">
          Save
        </Button>
      </form>
    </Dialog>
  );
};
