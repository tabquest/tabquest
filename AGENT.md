# Working on TabQuest

TabQuest is a new tab page built around the **quest**: something to finish, with its tabs, its steps and a next step. Every feature should help someone put work down or pick it back up. No streaks, points or badges.

## Commands

- `pnpm install`, `pnpm dev` (plain web page, data kept under `tq2dev:` keys)
- `pnpm check`: types and unit tests
- `pnpm build:chrome` / `build:edge` / `build:firefox`: writes `dist/`
- `pnpm e2e`: real browser checks against a Chrome build in `dist/`

## Map

| Path | What |
| --- | --- |
| `src/storage` | Record types and checks (`schema.ts`), the only way to save (`db.ts`), backup |
| `src/migration` | Moves 1.x data over. `v1.ts` converts, `run.ts` saves and verifies |
| `src/features/quests` | Quest rules (`model.ts`), saving and resuming tabs (`tabs.ts`) |
| `src/features/library` | Bookmarks, notes, lists |
| `src/features/home`, `settings` | The page itself |
| `src/ui` | Shared controls. Use these instead of making new ones |
| `src/background` | Reminders, badge, right-click menu, `tq` in the address bar |
| `manifests` | One manifest per browser |

## Rules for data

1. **Never write to or delete a 1.x localStorage key.** It is the user's original copy. Keys owned by 2.x start with `tq2:`.
2. **Save only through `db.tx()`.** It re-reads storage inside a lock, so two tabs cannot overwrite each other. Build the change from the state it hands you, never from what a component rendered earlier.
3. One storage key per item (`quest:<id>`, `note:<id>`). Do not store lists of items under one key.
4. Changed a record's shape? Update its check in `schema.ts` so old data still reads. Unknown fields are kept.
5. Deleting offers Undo. Deleting a list or collection never deletes what is inside.

## Rules for permissions

Adding a permission that shows a warning **turns the extension off** for everyone until they accept it. Anything like that goes in `optional_permissions` and is requested from a click (`askPermission`).

## Rules for the look

Read `DESIGN.md` first: it gives the reason for every choice. Colours exist only as the scene variables in `src/index.css`; components use names such as `bg-card` and `text-soft`. Check a change in day, dusk and night, and at 1280x640. Text is at least 14px. Everything works from the keyboard. The browser tests measure text contrast on the drawn page and fail below 4.5:1.

## Commits

Conventional Commits, enforced by a hook. `release-please` sets the version, so do not edit it by hand. Pushing a version tag publishes to all three stores.
