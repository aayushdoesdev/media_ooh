# v34 hero: the contract between the page and the 3D frame

The home page (React, `app/components/instant/*`) shows the 3D frame `public/journey/index.html` in **hero mode**
inside an `<iframe aria-hidden="true">`. The frame owns everything 3D (the dive from space, the night city, the
giant screen, the still fallback). The page owns everything a person reads or presses (the facts, the Instant
bar, the buttons). They talk with `postMessage` only.

## Address

`/journey/index.html?v=34&night&hero` plus, when needed:

| Parameter | Meaning |
| --- | --- |
| `skip` | Start at the hero view. The space intro is not played and its textures are not fetched. |
| `reduced` | Same as `skip`, and no camera drift (the page adds it for `prefers-reduced-motion`; the frame also checks the media query itself). |
| `still` | Force the still fallback (for tests). |
| `debug` | Existing debug hooks (`window.__city`). |

## Frame → page

`parent.postMessage({ type: 'ad-hero-state', phase, t, seconds, duration, live }, origin)`

| `phase` | When |
| --- | --- |
| `loading` | Until the first frame can be drawn. `t` is load progress 0..1 when known. |
| `intro` | While the dive plays. `seconds` since it started, `duration` its total length, `t = seconds / duration`. Sent at 10 Hz or more. |
| `ready` | The camera has settled on the giant screen. Sent once, and again in answer to `skip`. |
| `fallback` | No WebGL, a lost context or a device kept on a still: the frame shows the hero still with the creative laid on it. `live` is false. |

## Page → frame

`frame.contentWindow.postMessage({ type: 'ad-hero', action, ... }, origin)`

| `action` | Payload | Effect |
| --- | --- | --- |
| `creative` | `creative: { template, message, from, caret }` | Redraw the giant screen (also in the fallback). |
| `skip` | | Jump to the hero view, then send `ready`. |
| `pause` / `resume` | | Stop / restart drawing (the page sends them when the hero leaves / enters the viewport). |

## The creative

`public/journey/creative.js` is a plain ES module with no three.js in it, so the page can also draw the same
design on a 2D canvas (`import('/journey/creative.js?v=34')`):

```js
export const TEMPLATES;            // { birthday, anniversary, launch, shoutout }: { label, kicker, sample: { message, from } }
export function drawCreative(ctx, width, height, { template, message, from, caret, chip, standby });
```

`drawCreative` lays the design out for any aspect: a long strip (3:1 and wider), a landscape screen, a square or
tall screen. `chip: true` adds the "PREVIEW" chip. `standby: true` draws the empty screen with a caret.
Fonts are the site's own (`Archivo` with its width axis, `DM Sans`); callers load them first.

## Stills (rendered by `scripts/hero-stills.py`)

`public/journey/stills/hero-desktop.webp`, `hero-phone.webp` (the hero view, screen in standby),
`hero-space.webp`, `hero-space-phone.webp` (the opening frame of the dive) and `hero-corners.json`
(the screen's four corners in each hero still, as fractions of its width and height, clockwise from top left).
