# TabQuest design

A new tab opens dozens of times a day. It shows the next step and takes you back to it.

The page is **a few sheets of glass over a mountain**. The mountain is the one from the logo, and a quest is a climb up it.

| Decision | Reason |
| --- | --- |
| The next step is the largest text, on the largest card | You need to know what to do, not what the quest is called. |
| Steps are points on a path, the flag finishes the quest | You see how far you are without reading. Ticking a step never finishes the quest by itself. |
| The climb has its own row below the actions | A long next step or a second row of buttons must leave each point and the flag in reach. |
| One filled button: Resume | It is what people come for. |
| Glass only on the search box, Save tabs, the two cards and the dock | When everything is a box, nothing stands out. A new part goes inside one of these. |
| Other quests are the foot of the quest card, not cards of their own | Same reason. |
| Day and year in progress are thin rulers | TabQuest is known for them, but they are not what the page is about. |
| The week and Add a task stay in place while the list scrolls | You can switch days or add a task without losing your place. Examples belong in the empty state so they never look like real tasks. |
| Setup shows one example quest and offers the tour separately | People can save a first quest and get straight to work. |
| The sky follows the clock | It is the only decoration, and it means something. |
| One accent colour, on what is happening now | Colour used everywhere says nothing. |
| An empty quest asks "What is the next step?" | The page never makes up a step. |
| Undo instead of "Are you sure?" | Asking slows down the many right clicks to catch the one wrong one. |
| Words on buttons | An icon alone is only for actions everyone knows, and then it shows its name on hover. |

## Everything can be changed

All of it is in Customise, beside the page, so each choice is seen at once: theme, light, accent, background, fonts, text size, glass, corners, layout, and which cards show. The choices are `settings.look` in `storage/records.ts`.

A new choice needs a field there, a check in `validation.ts`, and a control in `features/settings`. Give it a default that changes nothing for people who never open the panel.

## The system

It lives in `packages/ui`. Run `pnpm dev:ui` to see every part in every scene.

- **Colours** exist only in `packages/ui/src/tokens.css`. A theme is three numbers: a hue for the mountains, a hue for the horizon, and how much colour. Lightness is fixed for day, dusk and night, so text stays readable for any hue. A new theme is one line in `features/appearance/look.ts`.
- **Glass** is the `glass` class. "Solid" in Customise and the system's "reduce transparency" turn it off.
- **Type** is Figtree until someone picks another. Only the chosen font is loaded.
- **Shape** comes from `rounded-control`, `rounded-lg` and so on, never a fixed number, because people can change the corners.
- **Components** follow [shadcn/ui](https://ui.shadcn.com), so its components can be copied in.

## Movement

It answers something the person did, and is over in half a second. With "reduce motion" on, nothing moves.

## Limits

- Text is 14px or larger and at least 4.5:1 against what is behind it (3:1 when large). `e2e/themes.spec.ts` measures this in every theme and light.
- The page fits 1280x640 without scrolling. Only the big clock layout may scroll there.
- At 390px wide the cards stack. Check that the search box, Save tabs and the whole climb fit without horizontal scrolling.
- Everything works from the keyboard and shows where the focus is.
- No gradient text, no glow, no movement that repeats by itself.

## Words

Say what the thing does, the way you would to a friend. No slogans.

## A new feature?

Add one stop to `TOUR` in `apps/extension/src/domain/tour.ts`, with `isNew: true`, and put its `data-tour` name on the thing it points at. The tour, "What's new" and Help pick it up. For a small "New" light beside it as well, add `<NewMark feature="…" />`. The light lasts seven days, or until the feature is used. New installs never see it.
