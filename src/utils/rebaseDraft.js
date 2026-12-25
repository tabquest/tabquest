const key = (value) => JSON.stringify(value);
const same = (a, b) => key(a) === key(b);
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

// Rows have no ids, so compare them whole: keep the draft, then apply what was added and removed elsewhere.
const rebaseList = (draft, before, after) => {
    const [old, now, mine] = [before, after, draft].map(list => new Set(list.map(key)));
    return [
        ...draft.filter(row => !old.has(key(row)) || now.has(key(row))),
        ...after.filter(row => !old.has(key(row)) && !mine.has(key(row))),
    ];
};

// Settings changed (often in another tab) while a form is open.
// What the person has edited stays, everything else takes the new value.
export const rebaseDraft = (draft, before, after) => {
    if (same(draft, before)) return after;
    if (same(after, before)) return draft;
    if ([draft, before, after].every(Array.isArray)) return rebaseList(draft, before, after);
    if (![draft, before, after].every(isObject)) return draft;
    return Object.fromEntries(Object.keys({ ...draft, ...after }).map(name =>
        [name, rebaseDraft(draft[name], before[name], after[name])]
    ));
};
