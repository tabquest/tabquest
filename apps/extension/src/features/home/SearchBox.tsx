import { Kbd } from '@tabquest/ui/badge';
import { cn } from '@tabquest/ui/lib/cn';
import { Camera, Search } from 'lucide-react';
import { type KeyboardEvent, type RefObject, type SubmitEvent, useId, useState } from 'react';
import { useAppState } from '@/storage/useAppState';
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
    <search className="relative z-40 block w-full">
      <form
        className="flex h-12 outline-ring has-[input:focus-visible]:outline-2 items-center gap-1 rounded-full bg-secondary pr-1.5 pl-5 transition-[background-color,box-shadow] duration-300 focus-within:bg-popover focus-within:shadow-lift hover:bg-popover tall:h-13"
        onSubmit={submit}
      >
        <Search aria-hidden size={19} className="shrink-0 text-muted-foreground" />
        <input
          ref={inputRef}
          role="combobox"
          aria-label="Search the web and TabQuest"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-activedescendant={isOpen && highlighted !== NONE ? `${listId}-${highlighted}` : undefined}
          autoComplete="off"
          placeholder="Search the web and your things"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setHighlighted(NONE);
          }}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onKeyDown={onKeyDown}
          className="h-full min-w-0 flex-1 bg-transparent px-2 text-[1.0625rem] outline-none placeholder:text-muted-foreground"
        />
        {USES_BROWSER_ENGINE && (
          <a
            href="https://lens.google.com"
            aria-label="Search with Google Lens"
            className="tip tip-end press grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Camera size={20} />
          </a>
        )}
        {!isFocused && (
          <Kbd aria-hidden className="mr-2.5">
            /
          </Kbd>
        )}
      </form>
      {isOpen && (
        <div
          id={listId}
          role="listbox"
          className="absolute inset-x-0 z-40 mt-2 max-h-[60vh] overflow-y-auto animate-rise rounded-xl bg-popover p-2.5 shadow-lift"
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
              className={cn(
                'flex cursor-pointer items-baseline gap-3 rounded-md px-3.5 py-2.5',
                index === highlighted && 'bg-muted',
              )}
            >
              <span className="w-18 shrink-0 text-sm text-muted-foreground">{result.kind}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">{result.title}</span>
              <span className="max-w-[40%] truncate text-sm text-muted-foreground">{result.detail}</span>
            </div>
          ))}
        </div>
      )}
    </search>
  );
};
