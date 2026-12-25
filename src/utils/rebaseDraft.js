const key = (value) => JSON.stringify(value);
const same = (a, b) => key(a) === key(b);
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

// How sure we are that two rows are the same favourite: 2 unchanged, 1 one field edited, 0 unrelated.
const likeness = (a, b) => {
    if (same(a, b)) return 2;
    return isObject(a) && isObject(b) && Object.keys(a).some(name => a[name] && a[name] === b[name]) ? 1 : 0;
};

// Rows have no ids, but they never change order. Returns a map from row number in `after` to row number in `before`.
// A row that could be more than one of the old ones is left out: guessing wrong would lose a favourite.
const matchRows = (before, after) => {
    const [m, n] = [before.length, after.length];
    const table = () => Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    const [head, tail, like] = [table(), table(), table()];
    for (let i = 0; i < m; i++) {
        for (let j = 0; j < n; j++) {
            like[i][j] = likeness(before[i], after[j]);
            head[i + 1][j + 1] = Math.max(head[i][j + 1], head[i + 1][j], like[i][j] && head[i][j] + like[i][j]);
        }
    }
    for (let i = m - 1; i >= 0; i--) {
        for (let j = n - 1; j >= 0; j--) {
            tail[i][j] = Math.max(tail[i + 1][j], tail[i][j + 1], like[i][j] && like[i][j] + tail[i + 1][j + 1]);
        }
    }
    const best = tail[0][0];
    const matches = new Map();
    for (let j = 0; j < n; j++) {
        const isNew = head.some((row, i) => row[j] + tail[i][j + 1] === best);
        const olds = before.flatMap((_, i) => like[i][j] && head[i][j] + like[i][j] + tail[i + 1][j + 1] === best ? [i] : []);
        if (!isNew && olds.length === 1) matches.set(j, olds[0]);
    }
    return matches;
};

// No link is ever dropped unseen. Removing a favourite only removes the version that was on screen,
// and when both tabs gave it a different link, both stay.
const rebaseList = (draft, before, after) => {
    const mine = matchRows(before, draft);
    const theirs = matchRows(before, after);
    const savedAt = new Map([...theirs].map(([j, i]) => [i, after[j]]));
    const merged = new Set();
    const kept = draft.flatMap((row, j) => {
        if (!mine.has(j)) return [row];
        const old = before[mine.get(j)];
        const saved = savedAt.get(mine.get(j));
        if (!saved) return same(row, old) ? [] : [row];
        if (row.url !== old.url && saved.url !== old.url && row.url !== saved.url) return [row];
        merged.add(saved);
        return [rebaseDraft(row, old, saved)];
    });
    const added = after.filter((row, j) => {
        if (merged.has(row) || kept.some(other => same(other, row))) return false;
        return !theirs.has(j) || !same(row, before[theirs.get(j)]);
    });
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
