import { Button } from '@tabquest/ui/button';
import { Field } from '@tabquest/ui/field';
import { Input, NativeSelect, Textarea } from '@tabquest/ui/input';
import { lazy, type SubmitEvent, Suspense, useState } from 'react';
import { applyChange } from '@/actions/applyChange';
import { parseTags, saveNote } from '@/domain/library';
import type { Note, NoteKind } from '@/storage/records';
import { Dialog } from '@/ui/Dialog';
import { useSingleSave } from '@/ui/useSingleSave';

// Only loaded when someone opens a markdown note.
const Markdown = lazy(() => import('react-markdown'));

const MarkdownView = ({ text }: { text: string }) => (
  <div className="prose mb-5 max-w-none text-foreground [--tw-prose-body:var(--foreground)] [--tw-prose-bold:var(--foreground)] [--tw-prose-bullets:var(--muted-foreground)] [--tw-prose-code:var(--foreground)] [--tw-prose-headings:var(--foreground)] [--tw-prose-links:var(--foreground)] [--tw-prose-quotes:var(--foreground)]">
    <Suspense fallback={<pre className="whitespace-pre-wrap">{text}</pre>}>
      <Markdown>{text}</Markdown>
    </Suspense>
  </div>
);

export interface NoteEditorProps {
  /** null writes a new note. */
  note: Note | null;
  onClose: () => void;
}

/** Markdown notes open to read first. Everything else opens to edit. */
export const NoteEditor = ({ note, onClose }: NoteEditorProps) => {
  const [isReading, setIsReading] = useState(note?.kind === 'markdown');
  const [title, setTitle] = useState(note?.title ?? '');
  const [body, setBody] = useState(note?.body ?? '');
  const [tags, setTags] = useState(note?.tags.join(', ') ?? '');
  const [kind, setKind] = useState<NoteKind>(note?.kind ?? 'note');
  const isCode = kind === 'snippet';

  const once = useSingleSave();
  const save = async (event: SubmitEvent) => {
    event.preventDefault();
    if (!title.trim() && !body.trim()) return onClose();
    const fields = { title: title.trim(), body, kind, tags: parseTags(tags) };
    await once(async () => {
      if (await applyChange(saveNote(note, fields))) onClose();
    });
  };

  if (isReading)
    return (
      <Dialog title={title || 'Untitled note'} onClose={onClose}>
        <MarkdownView text={body} />
        <Button onClick={() => setIsReading(false)}>Edit</Button>
      </Dialog>
    );
  return (
    <Dialog title={note ? 'Edit note' : 'New note'} onClose={onClose}>
      <form className="grid gap-4" onSubmit={(event) => void save(event)}>
        <Field label="Title">
          {(id) => (
            <Input
              id={id}
              autoFocus={!note}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          )}
        </Field>
        <Field label="Text">
          {(id) => (
            <Textarea
              id={id}
              rows={10}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              spellCheck={!isCode}
              className={isCode ? 'font-mono text-sm' : ''}
            />
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type">
            {(id) => (
              <NativeSelect
                id={id}
                value={kind}
                onChange={(event) => setKind(event.target.value as NoteKind)}
              >
                <option value="note">Plain text</option>
                <option value="markdown">Markdown</option>
                <option value="snippet">Code</option>
              </NativeSelect>
            )}
          </Field>
          <Field label="Tags" hint="Optional">
            {(id) => <Input id={id} value={tags} onChange={(event) => setTags(event.target.value)} />}
          </Field>
        </div>
        <Button type="submit" variant="default">
          Save
        </Button>
      </form>
    </Dialog>
  );
};
