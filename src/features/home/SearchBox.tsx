import { Camera } from 'lucide-react';
import { type KeyboardEvent, type RefObject, type SubmitEvent, useId, useState } from 'react';
import { useAppState } from '@/storage/useAppState';
import { classNames } from '@/ui/classNames';
import { attempt } from '@/ui/toastStore';
import { findResults, type OpenLibrary, type SearchResult } from './searchResults';
import { openOrSearch, USES_BROWSER_ENGINE } from './webSearch';

const NONE = -1;

export interface SearchBoxProps {
  inputRef: RefObject<HTMLInputElement | null>;
  onOpenLibrary: OpenLibrary;
}

export const SearchBox = ({ inputRef, onOpenLibrary }: SearchBoxProps) => {
  const state = useAppState();
  const listId = useId();
  const [text, setText] = useState('');
  const [highlighted, setHighlighted] = useState(NONE);
  const [isFocused, setIsFocused] = useState(false);
  const query = text.trim();
  const results = findResults(state, query, onOpenLibrary);
  const isOpen = isFocused && results.length > 0;

  const choose = (result: SearchResult) => {
    setText('');
    result.open();
  };
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const result = results[highlighted];
    if (result) choose(result);
    else if (query) void attempt(openOrSearch(query, state.settings.engine));
  };
  /** Wraps around, with "nothing highlighted" as one of the stops. */
  const moveHighlight = (by: 1 | -1) => {
    const stops = results.length + 1;
    setHighlighted((index) => ((index + 1 + by + stops) % stops) - 1);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      moveHighlight(event.key === 'ArrowDown' ? 1 : -1);
    } else if (event.key === 'Escape') {
      setText('');
      event.currentTarget.blur();
    }
  };

  return (
    <search className="relative block w-full">
      <form
        className="flex items-center rounded-xl border border-line bg-card pr-1.5 pl-4 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-(--focus)"
        onSubmit={submit}
      >
        <input
          ref={inputRef}
          role="combobox"
          aria-label="Search the web and TabQuest"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-activedescendant={isOpen && highlighted !== NONE ? `${listId}-${highlighted}` : undefined}
          autoComplete="off"
          placeholder="The web, your quests, your library"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setHighlighted(NONE);
          }}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onKeyDown={onKeyDown}
          className="min-h-12 w-full bg-transparent px-3 text-lg placeholder:text-soft focus:outline-none tall:min-h-14"
        />
        {USES_BROWSER_ENGINE && (
          <a
            href="https://lens.google.com"
            title="Search with Google Lens"
            aria-label="Search with Google Lens"
            className="grid size-11 shrink-0 place-items-center rounded-lg text-soft hover:bg-well hover:text-ink"
          >
            <Camera size={20} />
          </a>
        )}
        <button
          type="submit"
          className="min-h-11 shrink-0 rounded-lg px-4 font-bold whitespace-nowrap hover:bg-well"
        >
          Search
        </button>
      </form>
      {isOpen && (
        <div
          id={listId}
          role="listbox"
          className="absolute inset-x-0 z-30 mt-2 max-h-[60vh] overflow-y-auto rounded-xl bg-card p-2 shadow-2xl"
        >
          {results.map((result, index) => (
            <div
              key={result.kind + result.key}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === highlighted}
              tabIndex={-1}
              // Before blur, or the list closes before the click lands.
              onMouseDown={(event) => {
                event.preventDefault();
                choose(result);
              }}
              onMouseEnter={() => setHighlighted(index)}
              className={classNames(
                'flex cursor-pointer items-baseline gap-3 rounded-lg px-3 py-2',
                index === highlighted && 'bg-well',
              )}
            >
              <span className="w-18 shrink-0 text-sm text-soft">{result.kind}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">{result.title}</span>
              <span className="max-w-[40%] truncate text-sm text-soft">{result.detail}</span>
            </div>
          ))}
        </div>
      )}
    </search>
  );
};
