const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Settings changed (often in another tab) while a form is open.
// Fields the person has edited keep their text, all others take the new value.
export const rebaseDraft = (draft, before, after) =>
    Object.fromEntries(Object.keys({ ...draft, ...after }).map(key =>
        [key, same(draft[key], before[key]) ? after[key] : draft[key]]
    ));
