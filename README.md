# Name Sphere

A static page that shows, in four live panes, what a content-addressed network and an exact name sphere do without a central server.

1. **One word, one place.** A word resolves to exact coordinates on the sphere S², R = 6,371,009 m, in one of three lunes: Turtle, Hat or Spook.
2. **Place to content.** The nearest of 16 real IPFS files is fetched live by CIDv1.
3. **Same bytes everywhere.** Four independent public gateways are asked for the same CID. The first two verified copies are shown side by side with their full SHA-256 hashes, and "Flip one bit" shows what a mismatch looks like.
4. **Three spheres, one hash.** One hash is read as a place, a moment and a path.

There is no backend, API key, analytics or cookie. This is the staging build. The finished export is in `dist/`. It matches the current source, but the npm registry was unreachable when it was made, so it was assembled without Vite. [docs/VALIDATION.md](docs/VALIDATION.md) explains how; `npm ci && npm run build` replaces it with a standard build.

## Install, preview, rebuild

Needs Node 22.12 or newer.

```sh
npm ci
npm run preview       # serves the committed dist/ on http://127.0.0.1:4173
npm run dev           # development server
npm run build         # typecheck, then writes dist/
npm test              # unit tests
npm run verify:cids   # fetches every file from every gateway and checks its hash
npm run assets        # regenerates the coastlines and the Penrose tiling
```

`npm run test:browser` drives the built export in Chromium. Playwright is not a dependency; point `PLAYWRIGHT_MODULE` at an installed `playwright/index.mjs`.

Asset URLs are relative, so `dist/` works at a domain root, under `/ipfs/<cid>/`, or on an ENS name. Open it over HTTP, not as a `file://` path. The address keeps the word, and the section when one was opened: `#word=ocean&section=limits`. `og:image` is relative because the address is not known yet. Some link previews need an absolute URL, so replace it in `index.html` once the page has a fixed address, then rebuild.

## Pinned files

These are real files that the IPFS project publishes on its own sites. This repository did not pin them, and it has no pinning account. Each is a single raw block, so **the CID contains the file's SHA-256**: checking the hash checks the CID. "Providers" is the number of provider records `delegated-ipfs.dev` returned for that CID on 25 December 2026. It will change.

| File | CIDv1 | Bytes | Providers | Published at |
| --- | --- | --- | --- | --- |
| IPFS cube logo | `bafkreicncneocapbypwwe3gl47bzvr3pkpxmmobzn7zr2iaz67df4kjeiq` | 2,708 | 50 | `docs.ipfs.tech/images/ipfs-logo.svg` |
| IPLD logo | `bafkreih37phc6pzvgyg6orviir6lloyoz2odipk5auejp5saddpijn6efa` | 2,319 | 9 | `specs.ipfs.tech/img/ipld.svg` |
| Multiformats logo | `bafkreighdu5c726rmycnqakgzdz752hrv3hljaupe4u7xwdoyfb4knriu4` | 1,100 | 8 | `specs.ipfs.tech/img/multiformats.svg` |
| libp2p logo | `bafkreifwtwvptamcdzovajosu6ammnv2einnrkue5aunlgdqavzbyxxsvi` | 3,976 | 16 | `specs.ipfs.tech/img/libp2p.png` |
| IPFS Standards logo | `bafkreidypkqu4ifgbzofe7q6jphubb2l2azlq5ztm6idingkj5qcnzyipy` | 2,045 | 15 | `specs.ipfs.tech/img/ipfs-standards.svg` |
| Diagram: how peers ask for a block | `bafkreidmyyc4djdq2qe6ttozjnsaie56thzipcmkrvv3fahg2bigxvr37e` | 26,577 | 16 | `docs.ipfs.tech/assets/img/diagram-of-the-want-have-want-block-process.6ef862a2.png` |
| Diagram: what a gateway does | `bafkreifyahsjb67oy6fw5dc4tuytktrato23h2wnxhoubxgkwhdio4vrla` | 97,787 | 14 | `docs.ipfs.tech/assets/img/gateway.aa1475c6.png` |
| Diagram: encrypting content | `bafkreid7g3myy66jxgwj5vq3e3fp5qrjz2hftitc7rrid4akeii3ovor6a` | 61,734 | 14 | `docs.ipfs.tech/assets/img/content-encryption.adc5de58.png` |
| Diagram: Arbol's IPFS setup | `bafkreiegyzxladwt5xlh4m2k5u2rxlxjslxp2bxgeb6haikyizwrl3fprm` | 125,596 | 13 | `docs.ipfs.tech/assets/img/img-arbol-arch.20c4b7c0.svg` |
| Diagram: Snapshot's IPFS setup | `bafkreigjjlqpzf4tguhcz2g43jbeaxqpyoramtieomjeo3msdqx5mx4soi` | 103,873 | 15 | `docs.ipfs.tech/assets/img/img-snapshot-architecture.8c4fdba6.png` |
| IPFS docs share card | `bafkreierl2zlwf44jfmrbrrdk3ijabxqdgs72jrgrngc7ucjx425jljrs4` | 240,701 | 15 | `docs.ipfs.tech/images/social-card.png` |
| IPFS site share card | `bafkreiftcv76oytyik33cb3tezhlcy664dumgr2eb5ij7wkmx7qkc7xs3q` | 61,111 | 5 | `ipfs.tech/og-image.png` |
| Wikipedia puzzle globe | `bafkreicexc2mvsavqvmqthirwf2oq3kk6awbcou46cnub5fcp3ajjul4he` | 10,160 | 10 | `ipfs.tech/brands/wikipedia.webp` |
| ORCESTRA wordmark | `bafkreihgyg234i2niqbq4rkfytdh2yhrxmjng5zyi3gqpz4pkuw6jetwoa` | 2,462 | 10 | `ipfs.tech/brands/orcestra.svg` |
| Snapshot bolt | `bafkreigx7jvx4izczp2ptcyxg32ueiq2iformie6ne6zy2grplzkfe2qza` | 5,961 | 29 | `ipfs.tech/brands/snapshot.png` |
| Departure Mono font licence | `bafkreifwlzbhkdz4wzkdpkl7jx6xqhcy6gmslgkj3mrucajl4yhdeuaoqm` | 4,357 | 27 | `ipfs.tech/fonts/DepartureMono-LICENSE.txt` |

### Verify every CID

`npm run verify:cids` checks all 16 files on all four gateways. If you are behind a proxy, set `NODE_USE_ENV_PROXY=1`. By hand, each command must print the hash below it:

```sh
curl -sL https://ipfs.filebase.io/ipfs/bafkreicncneocapbypwwe3gl47bzvr3pkpxmmobzn7zr2iaz67df4kjeiq | sha256sum
#   4d1348e101e1c3ed626ccbe7c39ac76f53eec638396ff31d2019f7c65e292444  IPFS cube logo
curl -sL https://ipfs.filebase.io/ipfs/bafkreih37phc6pzvgyg6orviir6lloyoz2odipk5auejp5saddpijn6efa | sha256sum
#   fbfbce2f3f35360de746a8447cb5bb0ece9c343d5d050897f64018de84b7c428  IPLD logo
curl -sL https://ipfs.filebase.io/ipfs/bafkreighdu5c726rmycnqakgzdz752hrv3hljaupe4u7xwdoyfb4knriu4 | sha256sum
#   c71d3a2febd16604d80146c8f3fee8f1aeceb4828f2729fbd86ec143c53628a7  Multiformats logo
curl -sL https://ipfs.filebase.io/ipfs/bafkreifwtwvptamcdzovajosu6ammnv2einnrkue5aunlgdqavzbyxxsvi | sha256sum
#   b69daaf981821e5d5025d2a780c636ba221ad8aa84e828d5987005721c5ef2aa  libp2p logo
curl -sL https://ipfs.filebase.io/ipfs/bafkreidypkqu4ifgbzofe7q6jphubb2l2azlq5ztm6idingkj5qcnzyipy | sha256sum
#   787aa14e20a60e5c527e1e4bcf40874bd032b8773367903434ca4f6026e7087e  IPFS Standards logo
curl -sL https://ipfs.filebase.io/ipfs/bafkreidmyyc4djdq2qe6ttozjnsaie56thzipcmkrvv3fahg2bigxvr37e | sha256sum
#   6cc605c1a470d409e9cdd94b640413be99f287898a8d6bb280e6d0506bd63bf9  Diagram: how peers ask for a block
curl -sL https://ipfs.filebase.io/ipfs/bafkreifyahsjb67oy6fw5dc4tuytktrato23h2wnxhoubxgkwhdio4vrla | sha256sum
#   b801e490fbeec78b6e8c5c9d31354e209bb5b3eacdb9dd40dccab1c68772b158  Diagram: what a gateway does
curl -sL https://ipfs.filebase.io/ipfs/bafkreid7g3myy66jxgwj5vq3e3fp5qrjz2hftitc7rrid4akeii3ovor6a | sha256sum
#   7f36d98c7bc9b9ac9ed61b26cafec229ce8e59a262fc6281f00a2211b755d1f0  Diagram: encrypting content
curl -sL https://ipfs.filebase.io/ipfs/bafkreiegyzxladwt5xlh4m2k5u2rxlxjslxp2bxgeb6haikyizwrl3fprm | sha256sum
#   86c66eb00ed3edd67e334aed351baee992eefd06e6207c702158466d15ecaf8b  Diagram: Arbol's IPFS setup
curl -sL https://ipfs.filebase.io/ipfs/bafkreigjjlqpzf4tguhcz2g43jbeaxqpyoramtieomjeo3msdqx5mx4soi | sha256sum
#   c94ae0fc9793350e2ce8dcda42405e0fc3a2064d047312476d921c2fd65f9272  Diagram: Snapshot's IPFS setup
curl -sL https://ipfs.filebase.io/ipfs/bafkreierl2zlwf44jfmrbrrdk3ijabxqdgs72jrgrngc7ucjx425jljrs4 | sha256sum
#   915eb2bb179c495910c62356d09006f019a5fd26268b4c2fd049bf35d4ad3197  IPFS docs share card
curl -sL https://ipfs.filebase.io/ipfs/bafkreiftcv76oytyik33cb3tezhlcy664dumgr2eb5ij7wkmx7qkc7xs3q | sha256sum
#   b3157fe7627842b7b10773264eb163dee0e8c347440f509fd94cbfe0a17ef2dc  IPFS site share card
curl -sL https://ipfs.filebase.io/ipfs/bafkreicexc2mvsavqvmqthirwf2oq3kk6awbcou46cnub5fcp3ajjul4he | sha256sum
#   44b8b4cac8158559099d11b174e86d4af02c113a9cf09b40f4a27ec094d17c39  Wikipedia puzzle globe
curl -sL https://ipfs.filebase.io/ipfs/bafkreihgyg234i2niqbq4rkfytdh2yhrxmjng5zyi3gqpz4pkuw6jetwoa | sha256sum
#   e6c1b5be234d44030e4545c4c67d60f1bb12d3773846cd07e78f552de4927670  ORCESTRA wordmark
curl -sL https://ipfs.filebase.io/ipfs/bafkreigx7jvx4izczp2ptcyxg32ueiq2iformie6ne6zy2grplzkfe2qza | sha256sum
#   d7fa6b7e2322cbf4f98b1736f542221a415d16209e693d9c68d17af2a29350c8  Snapshot bolt
curl -sL https://ipfs.filebase.io/ipfs/bafkreifwlzbhkdz4wzkdpkl7jx6xqhcy6gmslgkj3mrucajl4yhdeuaoqm | sha256sum
#   b65e42750f3cb65437a97f4dfd781c58f199259949db2341012be60e32500e83  Departure Mono font licence
```

Swap the host for `ipfs.orbitor.dev`, `gateway.pinata.cloud` or `4everland.io` to ask another operator. With Kubo, `ipfs cat <cid> | sha256sum` needs no gateway at all.

To keep these files available yourself, run `ipfs pin add <cid>` for each one. To change the set, edit `src/data/objects.json`; only CIDv1 raw sha2-256 is accepted (`src/lib/cid.ts`).

## The rule: name-sphere/1

R, the lune names and their boundaries, the 49 surface bits, the 15″ per second clock and the ladder weights follow the definitions published at `pds.ein.place` (the What World Drop 002 page, its sample plate, and "The ladder"). **How a word becomes a cell is not published there, so the rule below was written for this page.** If What Word has its own rule, replace `hashWord` and `placeFromCell` in `src/lib/sphere.ts`.

1. Normalise the word: Unicode NFC, trim, lower case. Spaces are refused.
2. Hash its UTF-8 bytes with SHA-256. `printf lighthouse | sha256sum` gives the hash on the page.
3. The first 49 bits are the cell. The first 24 of those are the height band `b`; the next 25 are the longitude column `c`.
4. The cell centre is `z/R = (2b + 1 − 2²⁴) / 2²⁴` and `longitude = 360° × (2c + 1) / 2²⁶` east. Both are terminating decimals, printed in full. Equal steps of `z` cut equal areas, so every cell is 4πR² / 2⁴⁹, about 0.906 m².
5. Lunes are Turtle [−60°, 60°), Hat [60°, 180°) and Spook [180°, 300°), decided in integers. 2²⁵ columns do not divide by three, so one lune holds one column fewer than the others.
6. Each file stands where its own SHA-256 falls by steps 3 and 4. A word gets the nearest file by great-circle distance.

**Moment.** Clock angle = 15″ × UTC second of day + longitude, as an exact integer over 2¹⁹ arcseconds. Zero is mean midnight. The page shows the rounded angle, the exact fraction and the sampled UTC second, and the JSON receipt carries all three numbers needed to recompute it.

**Path.** The cell number written greedily in the weights 1, 8, 63, 496, 3905, … (the t values of the powers of 4 + √15). The receipt lists each weight, digit and remainder, and checks that the digits add back, that no two sevens are separated only by sixes, and that x² − 15t² = 1 on every rung.

## Limits

- A browser page cannot join the IPFS network by itself here, so it depends on public HTTP gateways. Hash checks remove trust in their bytes, not dependence on their uptime.
- Matching hashes prove identical bytes. They do not prove the gateways store them separately.
- `ipfs.io` and `dweb.link` are left out: on 25 December 2026 both answered ordinary fetches with 429, saying they now serve only their service worker gateway. `trustless-gateway.link` answered 521 and 525.
- 4EVERLAND was often slow, from under a second to more than 25. Pinata usually took 4 to 8 seconds. The page waits 25 seconds, and two matching gateways are enough.
- Gateways see the visitor's IP address and the CID. The word is never sent. The page's content policy blocks connections to any other host.
- Latitude, distance and drawings use rounded floating point. The cell, height, longitude, lune, clock angle and path do not.
- Two words can share a cell. For any given pair the odds are 1 in 2⁴⁹.
- The clock follows the mean sun and the device's clock. The real sun differs by up to about 16 minutes.

Checks and design review: [docs/VALIDATION.md](docs/VALIDATION.md). Design system: [DESIGN.md](DESIGN.md).

## Credits

Fonts: Archivo and IBM Plex Mono, SIL Open Font License. Coastlines: Natural Earth, public domain. The logos and diagrams are fetched live, not stored here, and belong to their owners.
