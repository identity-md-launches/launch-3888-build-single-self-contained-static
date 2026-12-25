# Validation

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
