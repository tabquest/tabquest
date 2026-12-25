# TabQuest design

A new tab opens dozens of times a day. It has one job: show the next step and take you back to it.

So the page is **one bright card on a quiet sky**. The card is the only solid thing on it. Everything else sits open on the sky, lined up in two columns, and gets no box.

| Decision | Reason |
| --- | --- |
| One white card, the same in day, dusk and night | The eye goes there first, at any hour. Nothing else may compete with it. |
| The next step is the largest text, the quest's name is small above it | You need to know what to do, not what it is called. |
| One black button: Resume | It is what people come for. Every other button on the card is quieter. |
| A tray under the card holds the steps | You see what comes next without a list on the page. Opening it covers the page instead of pushing it down. |
| Day and year in progress are rulers | TabQuest is known for them. Lines read as time passing, and they are not one more bar. |
| The week sits above today's tasks | Picking a day is how people plan. A dot means something is due. |
| Search top centre, sites bottom centre, settings bottom right | People already know these places from 1.x. |
| The sky follows the clock | It is the only decoration, and it means something. |
| People from 1.x keep their theme's colour | Losing it was the first thing they would notice. |
| One colour, on what is happening now: this hour, today, a tick, New | Colour used everywhere says nothing. |
| The page never makes up a step | An empty quest asks "What is the next step?" instead of showing words nobody wrote. |
| Only the flag finishes a quest | Ticking a step means that step is done, not everything. |
| Undo instead of "Are you sure?" | Asking every time slows down the many right clicks to catch the one wrong one. |
| Words on buttons | An icon alone is only for actions everyone knows, and then it shows its name on hover. |

## The system

It lives in `packages/ui`, so the extension and the website look the same. Run `pnpm dev:ui` to see every part in every scene.

- **Components** follow [shadcn/ui](https://ui.shadcn.com): the same names, variables and Radix parts, so its components can be copied in. Need something new? Look there first and put it in `packages/ui/src/components`.
- **Colours** exist only in `packages/ui/src/tokens.css`. Use names such as `bg-popover` and `text-muted-foreground`, never a colour code.
- **`on-paper`** switches everything inside it to dark ink on white. Only the focus card and its tray use it.
- **Type** is Mona Sans. Headings are medium weight and tight. Hierarchy comes from size, not from bold.
- **Shape**: buttons are pills, fields 12px, windows 24px, the focus card 32px.
- **Shadow**: one, for the card and for windows.

## Movement

Movement answers something the person did, and it is over in half a second.

- A press shrinks the button a little (`press`).
- A tick draws itself. The next step rises from the tray (`animate-deal`).
- Windows rise, the library slides in from its side, and both leave faster than they came.
- The chosen day slides to its new place.
- With "reduce motion" on, nothing moves.

## Limits

- Text is 14px or larger and at least 4.5:1 against what is behind it (3:1 when large), in every scene. The browser tests measure it.
- The page fits 1280x640 without scrolling.
- Everything works from the keyboard and shows where the focus is.
- No glow, no glass, no gradient text, no illustration.

## Something new to show people?

Add a name to `FEATURES` in `apps/extension/src/domain/newFeatures.ts` and put `<NewMark feature="…" />` beside it. It says "New" for seven days, or until it is used. New installs never see it.
