# TabQuest: Open Source Browser Extension

TabQuest is an **open source new tab page** for picking work back up. Save the tabs, the steps and the next thing to do as a **quest**, close everything, and resume it later in one click.

[![Chrome](https://img.shields.io/badge/Chrome-Web_Store-blue?logo=google-chrome&logoColor=white)](https://chromewebstore.google.com/detail/tabquest-new-tab-for-prod/ccghcponodnglklmafecngphpilfijpd)
[![Firefox](https://img.shields.io/badge/Firefox-Add--ons-orange?logo=firefox-browser&logoColor=white)](https://addons.mozilla.org/en-US/firefox/addon/tabquest-productivity-tool/)
[![Edge](https://img.shields.io/badge/Edge-Add--ons-0078D7?logo=microsoft-edge&logoColor=white)](https://microsoftedge.microsoft.com/addons/detail/tabquest-new-tab-for-pr/hjholpkdddnhaimhjmcfllmfmcihnhdb)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Better Stack Badge](https://uptime.betterstack.com/status-badges/v1/monitor/2hh66.svg)](https://tabquest.betteruptime.com)

<div align="center">
  <img src=".github/assets/preview.png" alt="TabQuest Preview" width="100%" />
</div>

## Getting Started

First, install dependencies:
```bash
  pnpm install
```

To start the development server (runs as a normal web page, without the browser's extension features):
```bash
  pnpm dev
```

This is a pnpm workspace: the extension is in `apps/extension`, the design system in `packages/ui` (`pnpm dev:ui` shows it). `apps/api` and `apps/landing` are placeholders for now.

To point the extension at other addresses, copy `apps/extension/.env` to `apps/extension/.env.local` and edit that.

## Build

```bash
  pnpm build:chrome   # or build:edge, build:firefox
```
Then load `dist/` as an unpacked extension.

## Check

```bash
  pnpm check          # format, lint, types and unit tests
  pnpm format         # fixes what can be fixed
  pnpm build:chrome && pnpm e2e   # real browser: updates a 1.x install, then a fresh one
```
`pnpm e2e` needs a browser once: `pnpm --filter @tabquest/extension exec playwright install chromium`.

## Features

- **Quests**: a goal with its tabs, steps and notes, drawn as a climb up a mountain. Save open tabs into it from the page, the toolbar, right-click or `Alt+Q`, and bring them back in one click.
- **Day and year in progress**, and your week at a glance.
- **Search**: the web, your quests, bookmarks, notes and tasks from one box. Type `tq` in the address bar to jump to a quest.
- **Library**: bookmarks, notes (plain, markdown, code) and task lists with reminders. Type `Call mum tomorrow 5pm` and the date is set.
- **Make it yours**: themes or your own colour, day, dusk and night, your own photo, any font, glass, corners, layout, and which cards show.
- **Focus timer**, editable favourite sites, and weather for a city of your choice.
- **Your data is yours**: stored in your browser only, with one-click backup and restore.

## Tech Stack

React, TypeScript, Tailwind CSS, shadcn/ui, Vite, Vitest, Playwright and Biome. See [AGENT.md](AGENT.md) for how it fits together and [DESIGN.md](DESIGN.md) for how it should look.

## External services

- **Weather** sends the city name to an open source [Val Town](https://www.val.town/x/TabQuest/weatherAPI) endpoint. New installs start with Chennai. If that request fails for Chennai, TabQuest requests the temperature for fixed city coordinates from [Open-Meteo](https://open-meteo.com/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), rounded to whole degrees). No device location is requested. Change or clear **Settings → General → Weather city** to choose another city or turn weather off.
- **Icons for every site**: asks Google's favicon service for each site's icon. This stays on for people updating from 1.x, who already had it. It is never used for tabs saved in a quest.

## Contributing

Please read our [Contributing Guide](CONTRIBUTING.md) and [Code of Conduct](CODE_OF_CONDUCT.md) to learn how you can help!

## License

This project is licensed under the [MIT License](LICENSE).
