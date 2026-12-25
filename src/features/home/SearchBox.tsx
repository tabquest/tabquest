import { Camera } from 'lucide-react';
import { useId, useState, type RefObject } from 'react';
import { ext, isWebUrl } from '../../platform/browser';
import { db, useDb } from '../../storage';
import type { State } from '../../storage/db';
import type { Engine } from '../../storage/schema';
import { attempt } from '../../ui/toast';
import { bringToFront } from './actions';
import { findQuests, makeCurrent, nextStep } from '../quests/model';
import { resume } from '../quests/tabs';
import type { LibraryTab } from '../library/Library';

const ENGINES: Record<Engine, string> = {
  Google: 'https://www.google.com/search?q=',
  DuckDuckGo: 'https://duckduckgo.com/?q=',
  Bing: 'https://www.bing.com/search?q=',
};
/** Chrome's store rules require its own default engine. Elsewhere the person picks one in Settings. */
const usesBrowserEngine = __BROWSER__ === 'chrome';

const webSearch = async (text: string, engine: Engine) => {
  if (usesBrowserEngine && ext?.search?.query) await ext.search.query({ text, disposition: 'CURRENT_TAB' });
  else location.assign(ENGINES[engine] + encodeURIComponent(text));
};
const looksLikeAddress = (text: string) => /^(https?:\/\/\S+|[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?)$/i.test(text) && !/^\d+(\.\d+)?$/.test(text);

interface Hit {
  key: string;
  kind: string;
  title: string;
  detail: string;
  go: () => void;
}
export const search = (s: State, text: string, open: (tab: LibraryTab, id: string) => void): Hit[] => {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const match = (...fields: string[]) => {
    const hay = fields.join('\n').toLowerCase();
    return words.every((w) => hay.includes(w));
  };
  return [
    ...findQuests(s, text).slice(0, 3).map((q): Hit => ({
      key: q.id,
      kind: 'Quest',
      title: q.title,
      detail: nextStep(q)?.text ?? (q.status === 'done' ? 'Finished' : 'No next step yet'),
      go: () => void (q.tabs.length ? attempt(resume(db, q)) : bringToFront(makeCurrent(q.id))),
    })),
    ...Object.values(s.link).filter((l) => match(l.title, l.url, ...l.tags)).slice(0, 4).map((l): Hit => ({
      key: l.id,
      kind: 'Bookmark',
      title: l.title,
      detail: l.url,
      go: () => (isWebUrl(l.url) ? location.assign(l.url) : open('bookmarks', l.id)),
    })),
    ...Object.values(s.note).filter((n) => match(n.title, n.body, ...n.tags)).slice(0, 3).map((n): Hit => ({
      key: n.id,
      kind: 'Note',
      title: n.title || n.body.slice(0, 60),
      detail: n.tags.join(', '),
      go: () => open('notes', n.id),
    })),
    ...Object.values(s.task).filter((t) => t.doneAt === null && match(t.title)).slice(0, 3).map((t): Hit => ({
      key: t.id,
      kind: 'Task',
      title: t.title,
      detail: (t.listId && s.list[t.listId]?.title) || 'Inbox',
      go: () => open('lists', t.listId ?? ''),
    })),
  ];
};

export const SearchBox = ({ inputRef, onOpen }: { inputRef: RefObject<HTMLInputElement | null>; onOpen: (tab: LibraryTab, id: string) => void }) => {
  const s = useDb();
  const listId = useId();
  const [text, setText] = useState('');
  const [at, setAt] = useState(-1);
  const [focused, setFocused] = useState(false);
  const query = text.trim();
  const goToWeb = () => {
    if (looksLikeAddress(query)) location.assign(/^https?:/i.test(query) ? query : `https://${query}`);
    else void attempt(webSearch(query, s.settings.engine));
  };
  const hits: Hit[] = query
    ? [
        ...search(s, query, onOpen),
        { key: 'web', kind: 'Web', title: looksLikeAddress(query) ? `Go to ${query}` : usesBrowserEngine ? `Search the web for “${query}”` : `Search ${s.settings.engine} for “${query}”`, detail: 'Enter', go: goToWeb },
        { key: 'yt', kind: 'Web', title: `Search YouTube for “${query}”`, detail: '', go: () => location.assign(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`) },
      ]
    : [];
  const pick = (hit?: Hit) => {
    if (hit) {
      setText('');
      hit.go();
    } else if (query) goToWeb();
  };
  const open = focused && hits.length > 0;
  return (
    <div className="relative w-full">
      <form
        role="search"
        className="flex items-center rounded-xl border border-line bg-card pr-1.5 pl-4 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-(--focus)"
        onSubmit={(e) => {
          e.preventDefault();
          pick(hits[at]);
        }}
      >
        <input
          ref={inputRef}
          role="combobox"
          aria-label="Search the web and TabQuest"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open && at >= 0 ? `${listId}-${at}` : undefined}
          autoComplete="off"
          placeholder="The web, your quests, your library"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setAt(-1);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              const n = hits.length + 1;
              setAt((i) => ((i + 1 + (e.key === 'ArrowDown' ? 1 : -1) + n) % n) - 1);
            } else if (e.key === 'Escape') {
              setText('');
              e.currentTarget.blur();
            }
          }}
          className="min-h-12 w-full bg-transparent px-3 text-lg placeholder:text-soft tall:min-h-14 focus:outline-none"
        />
        {usesBrowserEngine && (
          <a href="https://lens.google.com" title="Search with Google Lens" aria-label="Search with Google Lens" className="grid size-11 shrink-0 place-items-center rounded-lg text-soft hover:bg-well hover:text-ink">
            <Camera size={20} />
          </a>
        )}
        <button type="submit" className="min-h-11 shrink-0 rounded-lg px-4 font-bold whitespace-nowrap hover:bg-well">
          Search
        </button>
      </form>
      {open && (
        <ul id={listId} role="listbox" className="absolute inset-x-0 z-30 mt-2 max-h-[60vh] overflow-y-auto rounded-xl bg-card p-2 shadow-2xl">
          {hits.map((h, i) => (
            <li
              key={h.kind + h.key}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === at}
              // Before blur, or the list closes before the click lands.
              onMouseDown={(e) => {
                e.preventDefault();
                pick(h);
              }}
              onMouseEnter={() => setAt(i)}
              className={`flex cursor-pointer items-baseline gap-3 rounded-lg px-3 py-2 ${i === at ? 'bg-well' : ''}`}
            >
              <span className="w-18 shrink-0 text-sm text-soft">{h.kind}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">{h.title}</span>
              <span className="max-w-[40%] truncate text-sm text-soft">{h.detail}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
