# Validation

## Status: `dist/` matches the current source, but Vite did not produce it

On 25 December 2026 the build machine could not reach the npm registry or any gateway: its proxy closed every connection. `npm ci` failed, so **`npm run build` and the TypeScript check have not run on the current source**. To replace the export with a standard one, run `npm ci && npm run build && npm test && npm run test:browser`. Nothing in the source needs to change first.

How the committed `dist/` was made instead:

- React, react-dom, d3-geo, noble-hashes, the coastline data and `src/components/Globe.tsx` are the exact code Vite emitted in the previous committed bundle. The lockfile and `Globe.tsx` have not changed since then.
- Every other file in `src/` was compiled from the current source with Babel and joined to that code. It is not minified, so the script is 372 KB instead of 337 KB.
- `src/styles.css` was copied with only its font and tiling addresses rewritten. `index.html` changed only in its two asset names.
- **Method check:** the previous source, rebuilt this way, matched the previous Vite bundle in DOM and in full-page pixels in 12 of 12 states (three words at 320, 390, 768 and 1440, all sections open, clock fixed, gateways blocked).

## Checks on this `dist/`

Node 24.21 and headless Chromium, served at `/ipfs/demo/`. These are the builder's own results, not an independent certification.

| Check | Result |
| --- | --- |
| `npm run build`, `npm run typecheck` | **Not run.** Vite and TypeScript could not be installed. |
| `tests/browser.mjs` with local gateway replies | 44 of 44 passed. See the note below. |
| `tests/core.test.ts` | 24 of 24 passed in plain Node, with small stand-ins for Vitest and for noble's SHA-256. Vitest itself was not run. |
| `taste.mjs` probe at 320, 390 and 1440 | 15 of 16 passed, with gateways unreachable. See the exception below. |
| Live gateways, `npm run verify:cids` | **Not run on this build** |

**Local gateway replies.** The browser check ran on a copy of `dist/` whose 16 CIDs were swapped for the CIDs of local test files, and the four gateway addresses were answered from those files. This exercises fetching, hashing, comparison, layout and failure handling. It does not show that a real gateway answers today. The committed `dist/` contains only the real CIDs.

**Last live result, previous build, same day:** 16 of 16 files matched on all four gateways with CORS, and two or more live gateways proved the same bytes in Chromium. The fetching code (`src/lib/gateways.ts`) and the file list have not changed since.

The browser check covers:

- proof from two or more gateways, and the verified image drawing
- two full hashes side by side at 1440 and 1120, stacked at 390 and 320
- at 320, every hash in pane 3 inside its row with two groups per line, including the flipped-bit row
- the exact clock fraction and sampled second, on the page and in the receipt, at 2026-12-25T00:00:00Z
- Enter and button submit, refusal of a phrase, focus return, examples, shared links, Limits and skip links
- one flipped bit, "Fetch again", the arrow-key hash switch, holding the clock, copying the receipt with and without clipboard access
- a forged gateway reply being rejected, and one good copy not being called proof
- all gateways down, then recovery with "Try again"
- no overflow at 320, 390, 640, 720, 768, 896, 1024, 1120 and 1440 with a 64-letter word and every section open
- no contact with any host except the four gateways

**Probe exception.** `chrome` fails because surfaces have both a border and a shadow. The brief asks for "2px #141414 ink borders, hard shadows", so this stays.

## Review findings in this revision

| Finding | Reproduced | Fix |
| --- | --- | --- |
| `dist/` served the previous build | Yes. The old export failed 13 checks, including side-by-side hashes and the exact angle. | `dist/` regenerated as described above |
| Hash groups crossed the card border at 320 | Yes, in panes 1, 3 and 4 | `src/styles.css`, `.hash`: two groups per line when the card or `.copies` is 17.5rem wide or narrower. `.card` is now a query container. |
| The clipboard-refused check could not find its field | Test fault, not a page fault | `tests/browser.mjs` finds the field by its accessible name |

## Better Interface review

Scope: the whole page, including loading, success, partial, failed and mismatch states.

| Domain | Coverage |
| --- | --- |
| Accessibility | Checked: native controls, labels, skip link, focus return, live regions, reduced motion, reflow at 320 |
| Layout | Checked at the nine widths above. On this build, viewed: the page at 1440, the first screen at 390, pane 3 at 1280 and Moment at 390 |
| Writing | Checked: labels, errors, empty and failure text |
| Typography | Checked: five sizes, three weights, two families |
| Colors | Checked: token pairs computed, rendered text measured by the probe |
| UI | Checked: press, pressed, disabled, focus and motion states |

Earlier findings, all fixed. The overflow checks at nine widths passed again on this build:

| Severity | Where | Finding | Fix |
| --- | --- | --- | --- |
| High | `src/styles.css`, `p`, `bdi`, `fieldset label span` | A 64-letter word widened the page to 838px at 320 and 390 | Long words wrap |
| Medium | `src/styles.css`, `.pair` | Hash rows pushed the page 3px wide at 1024 | Two columns start at 70rem |
| Medium | `src/styles.css`, `.hash` | The word's hash ran out of its column at 1440 | Four groups per row inside facts |
| Medium | `src/styles.css`, `.three` | Path digits overflowed at 768 | Three columns start at 56rem |
| Medium | `src/components/SpheresPane.tsx` | The bare hash read as a small label above "Place" | The explanation now sits between them |
| Low | `src/styles.css`, `body` | Word spaces closed up ("lookthe") | `word-spacing: 0.08em` |
| Low | `src/components/WordPane.tsx`, `EXAMPLES` | A Japanese example had no bundled font | Replaced with "café". Any script still works as input. |

## Not checked

- The production build, the typecheck and real gateway replies on this build, as explained at the top.
- Firefox, Safari/WebKit and physical phones.
- A screen reader session, and browser zoom at 200%.
- Forced-colours mode, which has a style rule but was not viewed.
- The page on its final IPFS address. It was tested at a gateway-style path on a local server.
- Gateway uptime after this date.

Completion: the page and its interactions are complete. The standard Vite build, the typecheck and a live gateway run are still owed.
