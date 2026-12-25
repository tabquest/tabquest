# TabQuest design

**Dial: ENERGY 2 / RHYTHM 2 / MOTION 1**

The source is the logo: a violet mountain with a flag on the summit, inside a browser window. A quest is the climb.

| Decision | Reason |
| --- | --- |
| Violet mountains behind the page | They are the logo. Swap the brand and the page stops making sense. |
| The tall peak stands between the columns | It is the focal shape, and it keeps clear of the text. |
| Steps are points on a trail, the flag finishes | Shows how far along you are without a number or a progress bar. |
| Big clock, first two digits in the accent; search top centre; sites bottom centre; settings bottom right | People already know these places from 1.x. |
| One accent: green by night, amber at dusk, violet by day, or the person's own colour in all three | It marks only the way forward: the hour, Resume, the walked trail, a tick. |
| People from 1.x keep their theme's colour | Losing it was the first thing a 1.x user would notice. |
| The page never makes up a step | An empty quest asks “What is the next step?” instead of showing words nobody wrote. |
| Only the flag finishes a quest | Ticking a step means that step is done, not everything. |
| “Save tabs”, not “park” | It says what happens to the tabs. |
| No boxes on the page itself | The sky, a rule under each heading and white space do the grouping. Boxes are for dialogs. |
| National Park typeface | Drawn from the routed wooden signs on hiking trails. |
| Words on buttons, icons only where a word will not fit | A word needs no guessing. The few left (edit, delete, star, close, settings) are plain Lucide icons people already know. |
| Two radii: 8px for controls, 12px for windows | A control and a window should not look alike. |
| One shadow level, on windows and menus only | They are the only things above the page. |
| Motion only answers the pointer | The page opens dozens of times a day. |

## Limits

- Core colours: violet and its shades, white or near-white, one accent.
- Text is 14px or larger and at least 4.5:1 against everything it passes over, in every scene.
- Controls are at least 44px tall where a finger may use them.
- The sun, the moon and every hill are quiet enough for text to pass over them. The browser tests check it.
- No glow, no glass, no gradients except the sky.
