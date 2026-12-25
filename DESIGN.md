# Design

## Overview

Name Sphere is a working demo for people who want to check a claim, not read about one. It looks like a printed instrument: flat cream cards with ink borders and hard shadows, lying on a bright Penrose P3 floor. Flat geometry carries the colour; text stays ink on cream.

System-wide rules: one card per idea, a coloured top edge per pane, heavy headings, evidence shown in full. The two-column first card is specific to this page.

All tokens and styles are in `src/styles.css`. There is no CSS framework and no dark theme.

## Colors

Primitives are named by hue; components use the role tokens.

| Role token | Value | Job |
| --- | --- | --- |
| `--surface-card` | `--cream` `#ECEADF` | Cards and page base |
| `--surface-well` | `--paper` `#F7F5EE` | Header, inputs, neutral buttons, file preview |
| `--text`, `--line`, `--focus` | `--ink` `#141414` | Text, borders, shadows, focus ring |
| `--text-soft` | `--ink-soft` `#4A4A44` | Labels and notes |
| `--line-soft` | `#14141433` | Row dividers |
| `--action` / `--action-text` | `--blue` `#4B5BD6` / `#FFFFFF` | The one filled button, radio accent |
| `--link` | `#3342B0` | Links |
| `--good` | `#04684A` | Matching bytes |
| `--bad` | `#A5300E` | Errors and mismatches |
| `--lune-0`, `--lune-1`, `--lune-2` | `--emerald` `#059669`, `--blue`, `--magenta` `#D9468F` | Turtle, Hat, Spook |

`--coral` `#E8643A` marks the word's place: the headline highlight, the globe pin, the sun on the dial, and differing hash groups.

Contrast computed from the token pairs: text on card 15.27, soft text 7.39, link 6.83, good 5.64, bad 5.74, button label on blue 5.58, ink on coral 5.54.

The tiling (`public/tiling.svg`, made by `scripts/build-assets.mjs`) uses blue, sky and emerald thick rhombs with mostly coral thin rhombs, at 82% opacity with 2.5-unit ink lines.

## Typography

- `--sans`: Archivo variable (local woff2, Latin, weights 100 to 900), then system sans. Used for everything except code.
- `--mono`: IBM Plex Mono 400 (local woff2, Latin). Used only for hashes, CIDs, commands and fetched text.
- Weights in use: 400 body, 700 labels, values and controls, 900 headings.

| Token | Size | Use |
| --- | --- | --- |
| `--size-small` | 13px | Notes, hashes, table cells |
| `--size-body` | 16px | Body, labels, buttons |
| `--size-lead` | 20px | `h3`, brand, word input, `.big` values |
| `--size-title` | 28px | `h2` |
| `--size-display` | 36px, 56px from 45rem | `h1` |

Body line height is 1.5, headings 1.1, the headline 1. Tracking is −0.03em on `h1` and −0.015em on `h2`. Body has `word-spacing: 0.08em` because Archivo kerns tightly around spaces. Paragraphs stop at 65ch. Changing numbers use tabular figures.

## Layout

- `main` is at most 75rem wide, with 12 to 28px side margins. `--gap` separates cards and `--pad` pads them: 20px and 16px, then 28px and 28px from 45rem.
- First card (`.word-pane`): form, `.result` (heading and coordinates), globe, `.readout` facts in one column, so the answer sits on the first phone screen. From 56rem the globe takes the right column.
- `.pair` (panes 2 and 3): one column, then 5:8 from 70rem.
- `.versus` (first two verified copies): two equal columns when `.copies` is at least 35rem wide, by container query, so it holds at every desktop width. Stacked below that.
- `.three` (pane 4): one column, then three from 56rem. `.limits`: two columns from 48rem.
- `.hash` shows 4 groups per row, 8 from 40rem. Inside `.facts` and `.versus` it stays at 4, so the groups of two copies line up. When the card's content (or `.copies`) is 17.5rem wide or narrower, every hash drops to 2 groups per row. `.card` and `.copies` are the query containers.
- Long words, CIDs and commands wrap. Nothing is cut with an ellipsis. Checked for overflow from 320 to 1440px.
- The tiling is a fixed `body::before` layer that ignores the pointer.

## Elevation & Depth

Depth is drawn, not blurred. Cards use `--shadow` (5px, 6px from 45rem), buttons a 3px ink offset. Pressing a button moves it 3px onto its shadow. There are no soft shadows and no overlays.

## Shapes

Corners are square. Structural borders are 2px ink (`--border`), and cards have an 8px top edge in `--accent`. Circles are kept for the globe, dial, pin and sun; a square marks a file on the globe.

## Components

| Pattern | Source | Notes |
| --- | --- | --- |
| Card | `.card` | Set `--accent` for the top edge. Never nest cards. |
| Button | `.button`, `.primary`, `.small` | One `.primary` per page. States: hover underline, press, `aria-pressed` inverted, disabled dashed. |
| Word form | `src/components/WordPane.tsx` | Checks on submit, shows the fix under the field, returns focus. |
| Facts | `Facts` in `src/components/ui.tsx` | Label and value rows that wrap when narrow. |
| Hash | `Hash` in `src/components/ui.tsx` | Groups of 8. Pass `against` to mark the groups that differ. |
| Copy button | `CopyButton` in `src/components/ui.tsx` | Announces success or failure. Pass `field` to reveal a selected, read-only textarea when the clipboard is refused; without it, the text must already be visible nearby. |
| Globe | `src/components/Globe.tsx` | Needs `place` and `label`; `object` adds the route, `animate` turns the globe over 600ms. |
| Gateway row | `src/components/GatewayPane.tsx` | `Row`. Fetching, same, different and failed, each with words and an icon where settled. The first two matches go in `.versus`; the rest stay in the list below. |
| Preview | `src/components/ContentPane.tsx` | Loading, image, text and failure with a retry. One status line stays mounted through all of them and takes focus on retry. Shows verified bytes only. |
| Section link | `toSection` in `src/App.tsx`, `src/lib/fragment.ts` | Writes `#word=…&section=…`, then scrolls to and focuses the section. Sections need `tabIndex={-1}`. |
| Disclosure | native `details` and `summary` | Chevron turns when open. |

Focus is a 3px ink outline with a 3px offset. Sections focused as jump targets show no ring. Smooth scrolling and button movement run only without a reduced-motion preference, and the globe jumps instead of turning. The clock can be held.

## Do's and Don'ts

- Do use role tokens. Add a role before reusing one for a different job.
- Do keep text on cream or paper, never directly on the tiling.
- Do pair every status colour with words.
- Don't add a second filled button, rounded corners, blurred shadows or all-caps labels.
- Don't use the mono face for prose.

To add a page: start with the header and `main`, use one `.card` per idea with an `h2`, put data in `Facts` or `Hash`, and pick an `--accent` from the existing hues.
