# Working on TabQuest

TabQuest is a new tab page built around the **quest**: something to finish, with its tabs, its steps and a next step. Every feature should help someone put work down or pick it back up. No streaks, points or badges.

## Commands

- `pnpm install`, `pnpm dev` (plain web page, data kept under `tq2dev:` keys)
- `pnpm check`: format, lint, types and unit tests. `pnpm format` fixes what can be fixed
- `pnpm build:chrome` / `build:edge` / `build:firefox`: writes `dist/`
- `pnpm e2e`: real browser checks against a Chrome build in `dist/`

## Map

A file may import only from rows above its own, never from rows below. `src/ui` is stricter: it may use only `src/platform`. The linter fails the build otherwise, and also on import cycles.

| Path | What |
| --- | --- |
| `src/platform` | The browser: extension API, web addresses, downloads |
| `src/storage` | Record types (`records.ts`), their checks (`validation.ts`), the only way to save (`database.ts`) |
| `src/domain` | The rules, as plain functions: quests, tasks, lists, dates, backup. No React, no browser |
| `src/migration` | Moves 1.x data over. `convertV1.ts` converts, `migrateV1.ts` saves and verifies |
| `src/ui` | Shared controls. They get everything as props and know nothing about saved data |
| `src/actions` | Things a person does: save a change, tell them, offer Undo. Used by every screen |
| `src/features` | The screens: `home`, `library`, `quests`, `settings`, `popup`, and `appearance` (scenes, photo) |
| `src/background` | Reminders, badge, right-click menu, `tq` in the address bar. Uses no screen code |
| `src/app`, `src/entries` | Starts a page: load data, set colours, draw, recover from a crash |
| `tests`, `e2e` | Unit tests by layer (Vitest), real browser tests (Playwright) |
| `manifests` | One manifest per browser |

## Rules for code

1. Everything is TypeScript. The one exception is `public/boot.js`, which runs before the bundle.
2. `PascalCase.tsx` holds the component it is named after, `useThing.ts` a hook, `camelCase.ts` anything else. Named exports only.
3. One exported component per file. A small helper only it uses may stay beside it. `ui/Field.tsx` and `ui/inputs.tsx` are families of the same control.
4. A rule about data is a pure function in `domain`: it takes the state and returns a `Change`, or `null` for nothing. Test it there. Components only call it through `actions`.
5. No `any`, no `!`, no nested ternaries. A cast is allowed only where a value enters from outside, such as storage or a browser API with missing types.
6. Say names in full: `task`, not `t`. Booleans read as a question: `isOpen`, `hasFailed`.
7. A comment says why, not what.

## Rules for data

1. **Never write to or delete a 1.x localStorage key.** It is the user's original copy. Keys owned by 2.x start with `tq2:`.
2. **Save only through `db.update()`.** It re-reads storage inside a lock, so two tabs cannot overwrite each other. Build the change from the state it hands you, never from what a component rendered earlier.
3. One storage key per item (`quest:<id>`, `note:<id>`). Do not store lists of items under one key.
4. Changed a record's shape? Update its check in `validation.ts` so old data still reads. Unknown fields are kept.
5. Deleting offers Undo. Deleting a list or collection never deletes what is inside.

## Rules for permissions

Adding a permission that shows a warning **turns the extension off** for everyone until they accept it. Anything like that goes in `optional_permissions` and is requested from a click (`askPermission`).

## Rules for the look

Read `DESIGN.md` first: it gives the reason for every choice. Colours exist only as the scene variables in `src/index.css`; components use names such as `bg-card` and `text-soft`. Check a change in day, dusk and night, and at 1280x640. Text is at least 14px. Everything works from the keyboard. The browser tests measure text contrast on the drawn page and fail below 4.5:1.

## Commits

Conventional Commits, enforced by a hook. `release-please` sets the version, so do not edit it by hand. Pushing a version tag publishes to all three stores.
