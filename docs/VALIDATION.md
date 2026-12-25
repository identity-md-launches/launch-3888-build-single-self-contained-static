# Validation

## Status: `dist/` does not contain the current source

**Incomplete.** The source has changes for seven review findings, but `dist/` is still the previous build. On 25 December 2026 the build machine could not reach the npm registry (every proxy connection was dropped), so `npm ci` failed and nothing after it could run. To finish: `npm ci && npm run build && npm test && npm run test:browser`, then replace this section with the results.

| Check on the changed source | Result |
| --- | --- |
| `npm run build`, typecheck, `npm test`, `npm run test:browser`, `taste.mjs` | **Not run** |
| Address fragment and clock logic, run directly in Node with types stripped | Ran. `#word=ocean&section=limits` reads back as both parts, and lighthouse at 2026-12-25T00:00:00Z gives 55,502,546,625 / 524,288 arcseconds. |
| Findings reproduced in a browser | **Not run.** Causes were confirmed by reading the source only. |
| Layout, focus and contrast of the changed parts | **Not viewed** |

Source changes, none of them seen in a browser:

| Finding | Where | Change |
| --- | --- | --- |
| Hashes were stacked | `src/components/GatewayPane.tsx`, `src/styles.css` `.versus` | First two verified copies in two columns, stacked on phones |
| Exact angle was missing | `src/components/SpheresPane.tsx` | Exact fraction and sampled second on the page and in the receipt |
| One-match verdict miscounted replies | `src/components/GatewayPane.tsx` | New wording |
| Limits link dropped the word | `src/lib/fragment.ts`, `src/App.tsx` | Word and section share the fragment |
| Retry lost focus | `src/components/ContentPane.tsx` | A status line that stays mounted takes focus |
| Copy fallback had no text to select | `src/components/ui.tsx` `CopyButton` | Read-only field with the full receipt |
| Coordinates were below the first phone screen | `src/components/WordPane.tsx` | Result moved above the globe |

Everything below describes the previous build, which is the one in `dist/`.

Run on 25 December 2026 with Node 24.21 and Chromium 161 (headless), against the final `dist/`. These are the builder's own results, not an independent certification.

## Commands and results

| Check | Result |
| --- | --- |
| `npm run build` (`tsc --noEmit`, then Vite) | Passed, no type errors |
| `npm test` | 20 of 20 passed. Includes the published count chain, the 3210 example and all 496 width-three words. |
| `npm run verify:cids` | 16 of 16 files matched on all four gateways, with CORS |
| `npm run test:browser` | All 28 checks passed |
| `taste.mjs` design probe at 320, 390 and 1440 | 15 of 16 passed. See the exception below. |

The browser check serves `dist/` under `/ipfs/demo/` with the content policy active and real gateways. It covers:

- live proof from two or more gateways, and the verified image drawing
- Enter and button submit, refusal of a phrase, focus return, examples, shared links
- one flipped bit, "Fetch again", the arrow-key hash switch, holding the clock, copying the receipt
- a forged gateway reply being rejected, and one good copy not being called proof
- all gateways down, then recovery with "Try again"
- no overflow at 320, 390, 640, 720, 768, 896, 1024, 1120 and 1440 with a 64-letter word and every section open
- no contact with any host except the four gateways and 4EVERLAND's per-file subdomains

**Probe exception.** `chrome` fails because surfaces have both a border and a shadow. The brief asks for "2px #141414 ink borders, hard shadows", so this stays.

## Better Interface review

Scope: the whole page, including loading, success, partial, failed and mismatch states.

| Domain | Coverage |
| --- | --- |
| Accessibility | Checked: native controls, labels, skip link, focus return, live regions, reduced motion, reflow at 320 |
| Layout | Checked at the nine widths above; screenshots viewed at 390, 768 and 1440 |
| Writing | Checked: labels, errors, empty and failure text |
| Typography | Checked: five sizes, three weights, two families |
| Colors | Checked: token pairs computed, rendered text measured by the probe |
| UI | Checked: press, pressed, disabled, focus and motion states |

Findings, all fixed and rechecked:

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

- Firefox, Safari/WebKit and physical phones.
- A screen reader session, and browser zoom at 200%.
- Forced-colours mode, which has a style rule but was not viewed.
- The page on its final IPFS address. It was tested at a gateway-style path on a local server.
- Gateway uptime after this date.

Completion: complete for the stated scope, with the limits above.
