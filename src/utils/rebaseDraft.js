const key = (value) => JSON.stringify(value);
const same = (a, b) => key(a) === key(b);
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

// How sure we are that two rows are the same favourite: 2 unchanged, 1 one field edited, 0 unrelated.
const likeness = (a, b) => {
    if (same(a, b)) return 2;
    return isObject(a) && isObject(b) && Object.keys(a).some(name => a[name] && a[name] === b[name]) ? 1 : 0;
};

// Rows have no ids, but they never change order. Returns a map from row number in `after` to row number in `before`.
const matchRows = (before, after) => {
    const best = Array.from({ length: before.length + 1 }, () => Array(after.length + 1).fill(0));
    for (let i = before.length - 1; i >= 0; i--) {
        for (let j = after.length - 1; j >= 0; j--) {
            const like = likeness(before[i], after[j]);
            best[i][j] = Math.max(best[i + 1][j], best[i][j + 1], like && like + best[i + 1][j + 1]);
        }
    }
    const matches = new Map();
    for (let i = 0, j = 0; i < before.length && j < after.length;) {
        const like = likeness(before[i], after[j]);
        if (like && best[i][j] === like + best[i + 1][j + 1]) matches.set(j++, i++);
        else if (best[i][j] === best[i + 1][j]) i++;
        else j++;
    }
    return matches;
};

const rebaseList = (draft, before, after) => {
    const mine = matchRows(before, draft);
    const theirs = matchRows(before, after);
    const savedAt = new Map([...theirs].map(([j, i]) => [i, after[j]]));
    const kept = draft.flatMap((row, j) => {
        if (!mine.has(j)) return [row];
        const old = before[mine.get(j)];
        if (savedAt.has(mine.get(j))) return [rebaseDraft(row, old, savedAt.get(mine.get(j)))];
        // Removed elsewhere: goes, unless it was edited here.
        return same(row, old) ? [] : [row];
    });
    const added = after.filter((row, j) => !theirs.has(j) && !kept.some(other => same(other, row)));
    return [...kept, ...added];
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
