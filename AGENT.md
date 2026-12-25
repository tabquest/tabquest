# Working on TabQuest

TabQuest is a new tab page built around the **quest**: something to finish, with its tabs, its steps and a next step. Every feature should help someone put work down or pick it back up. No streaks, points or badges.

## Folders

This is a pnpm workspace.

| Folder | What |
| --- | --- |
| `apps/extension` | The extension. Everything below is about this folder unless it says otherwise |
| `packages/ui` | The design system, used by the extension and the website |
| `apps/api` | The server. A placeholder until 2.0 has been tested with real people |
| `apps/landing` | The website. Also a placeholder |

## Commands, from the root

- `pnpm install`, `pnpm dev` (plain web page, data kept under `tq2dev:` keys)
- `pnpm dev:ui`: every component in every scene. Also `pnpm dev:api` and `pnpm dev:landing`
- `pnpm check`: format, lint, types and unit tests. `pnpm format` fixes what can be fixed
- `pnpm build:chrome` / `build:edge` / `build:firefox`: writes `dist/` in the root
- `pnpm e2e`: real browser checks against a Chrome build in `dist/`

## Addresses

Our own web addresses live in `apps/extension/.env` and are read only through `src/platform/env.ts`. Copy the file to `.env.local` to change one on your machine. **Never put a secret there**: every value ends up readable inside the extension. Secrets belong in `apps/api/.env`, which Git ignores.

## Map

A file may import only from rows above its own, never from rows below. `src/ui` is stricter: it may use only `src/platform`. The linter fails the build otherwise, and also on import cycles.

| Path | What |
| --- | --- |
| `src/platform` | The browser: extension API, web addresses, downloads |
| `src/storage` | Record types (`records.ts`), their checks (`validation.ts`), the only way to save (`database.ts`) |
| `src/domain` | The rules, as plain functions: quests, tasks, lists, dates, backup, the tour. No React, no browser |
| `src/migration` | Moves 1.x data over. `convertV1.ts` converts, `migrateV1.ts` saves and verifies |
| `src/ui` | Shared parts that only make sense in the extension: messages, site icons. The rest comes from `@tabquest/ui` |
| `src/actions` | Things a person does: save a change, tell them, offer Undo. Used by every screen |
| `src/features` | The screens: `home`, `library`, `quests`, `settings`, `popup`, `onboarding`, and `appearance` (themes, mountains, photo) |
| `src/background` | Reminders, badge, right-click menu, `tq` in the address bar. Uses no screen code |
| `src/app`, `src/entries` | Starts a page: load data, set colours, draw, recover from a crash |
| `tests`, `e2e` | Unit tests by layer (Vitest), real browser tests (Playwright) |
| `manifests` | One manifest per browser |

## Rules for code

1. Everything is TypeScript. The one exception is `public/boot.js`, which runs before the bundle.
2. `PascalCase.tsx` holds the component it is named after, `useThing.ts` a hook, `camelCase.ts` anything else. `packages/ui` uses shadcn's `kebab-case.tsx`. Named exports only.
3. One exported component per file. A small helper only it uses may stay beside it. In `packages/ui` one file may hold a family, such as `tabs.tsx`.
4. A rule about data is a pure function in `domain`: it takes the state and returns a `Change`, or `null` for nothing. Test it there. Components only call it through `actions`.
5. No `any`, no `!`, no nested ternaries. A cast is allowed only where a value enters from outside, such as storage or a browser API with missing types.
6. Say names in full: `task`, not `t`. Booleans read as a question: `isOpen`, `hasFailed`.
7. A comment says why, not what.
8. A new feature adds a stop to `TOUR` in `domain/tour.ts`. See the end of `DESIGN.md`.

## Rules for data

1. **Never write to or delete a 1.x localStorage key.** It is the user's original copy. Keys owned by 2.x start with `tq2:`.
2. **Save only through `db.update()`.** It re-reads storage inside a lock, so two tabs cannot overwrite each other. Build the change from the state it hands you, never from what a component rendered earlier.
3. One storage key per item (`quest:<id>`, `note:<id>`). Do not store lists of items under one key.
4. Changed a record's shape? Update its check in `validation.ts` so old data still reads. Unknown fields are kept.
5. Deleting offers Undo. Deleting a list or collection never deletes what is inside.

## Rules for permissions

Adding a permission that shows a warning **turns the extension off** for everyone until they accept it. Anything like that goes in `optional_permissions` and is requested from a click (`askPermission`).

## Rules for the look

Read `DESIGN.md` first: it gives the reason for every choice. Colours exist only in `packages/ui/src/tokens.css`; components use names such as `bg-popover` and `text-muted-foreground`. Check a change in day, dusk and night, and at 1280x640. Text is at least 14px. Everything works from the keyboard. The browser tests measure text contrast on the drawn page and fail below 4.5:1.

The code the first paint needs stays under 120 KB gzipped. Dialogs load right after it: import them from `PagePanel.tsx` or with `lazy`, never from a file the page itself uses.

## Commits

Conventional Commits, enforced by a hook. `release-please` sets the version, so do not edit it by hand. Pushing a version tag publishes to all three stores.
