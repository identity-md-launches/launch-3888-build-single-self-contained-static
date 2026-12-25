import { createHash } from "node:crypto";
import { describe, expect, it, vi, afterEach } from "vitest";
import { OBJECTS, nearestObject } from "../src/lib/catalog";
import { cidOfDigest, digestOfCid } from "../src/lib/cid";
import { angleToDms, clockAngle, DAY, DEN, meanNoon, TURN } from "../src/lib/clock";
import { fetchCopy, flipOneBit, GATEWAYS, sameBytes } from "../src/lib/gateways";
import { fragment, readFragment } from "../src/lib/fragment";
import { isLegalWord, ladderReceipt, rungs, WIDTH } from "../src/lib/ladder";
import { distance, dyadic, hashWord, normalizeWord, placeFromCell, placeFromHash, R, toHex } from "../src/lib/sphere";

const at = (w: string) => placeFromHash(hashWord(w));
const sha = (b: string | Uint8Array) => createHash("sha256").update(b).digest("hex");

describe("word to place", () => {
  it("hashes the plain UTF-8 word, as sha256sum does", () => {
    for (const w of ["turtle", "café", "雨"]) expect(toHex(hashWord(w))).toBe(sha(w));
  });
  it("ignores case, outer space and Unicode form", () => {
    for (const v of ["Café", " CAFÉ ", "cafe\u0301"]) expect(normalizeWord(v)).toEqual({ ok: true, word: "café" });
  });
  it("refuses anything that is not one word", () => {
    for (const v of ["", "  ", "two words", "a/b", "<b>", "-x", "x".repeat(65)]) expect(normalizeWord(v).ok).toBe(false);
  });
  it("is deterministic and separates different words", () => {
    expect(at("turtle").cell).toBe(at("turtle").cell);
    expect(at("turtle").cell).not.toBe(at("turtles").cell);
    expect(at("turtle").cell).toBe(BigInt("0x" + sha("turtle").slice(0, 14)) >> 7n);
  });
  it("prints exact terminating decimals", () => {
    expect(dyadic(3n, 2n)).toBe("0.75");
    expect(dyadic(-1n, 24n)).toBe("-0.000000059604644775390625");
    expect(dyadic(8n, 2n)).toBe("2");
  });
  it("puts lunes on [-60,60), [60,180), [180,300) at the exact column boundaries", () => {
    const first = [0n, 0n, 0n];
    const col = (deg: number) => BigInt(Math.floor((deg / 360) * 2 ** 25));
    expect(placeFromCell(col(59.9)).lune).toBe(0);
    expect(placeFromCell(col(60) + 1n).lune).toBe(1);
    expect(placeFromCell(col(179.9)).lune).toBe(1);
    expect(placeFromCell(col(180)).lune).toBe(2);
    expect(placeFromCell(col(299.9)).lune).toBe(2);
    expect(placeFromCell(col(300) + 1n).lune).toBe(0);
    for (let i = 0; i < 60_000; i++) first[at(`w${i}`).lune]!++;
    for (const n of first) expect(Math.abs(Number(n) - 20_000)).toBeLessThan(700); // about 6 sigma
  });
  it("lands on the unit sphere at every extreme", () => {
    for (const c of [0n, (1n << 49n) - 1n, 1n << 48n]) {
      const p = placeFromCell(c);
      expect(Math.hypot(...p.xyz)).toBeCloseTo(1, 14);
      expect(p.lon).toBeGreaterThanOrEqual(-180);
      expect(p.lon).toBeLessThan(180);
    }
    expect(() => placeFromCell(1n << 49n)).toThrow();
    expect((4 * Math.PI * R * R) / 2 ** 49).toBeCloseTo(0.906, 3);
  });
});

describe("place to content", () => {
  it("round-trips every CID and keeps them unique", () => {
    for (const o of OBJECTS) expect(cidOfDigest(digestOfCid(o.cid))).toBe(o.cid);
    expect(new Set(OBJECTS.map((o) => o.cid)).size).toBe(OBJECTS.length);
  });
  it("rejects CIDs that are not raw sha2-256", () => {
    expect(() => digestOfCid("QmPZ9gcCEpqKTo6aq61g2nXGUhM4iCL3ewB6LDXZCtioEB")).toThrow();
    expect(() => digestOfCid("bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi")).toThrow();
  });
  it("picks the nearest file, and every file is reachable by some word", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 3000; i++) {
      const p = at(`word${i}`);
      const { object, metres } = nearestObject(p);
      for (const o of OBJECTS) expect(distance(p, o.place)).toBeGreaterThanOrEqual(metres);
      seen.add(object.cid);
    }
    expect(seen.size).toBe(OBJECTS.length);
  });
});

describe("solar clock", () => {
  const p = at("turtle");
  it("advances exactly 15 arcseconds each second and closes in one day", () => {
    const t = 1_798_208_000n;
    const step = (clockAngle(p, t + 1n) - clockAngle(p, t) + TURN * DEN) % (TURN * DEN);
    expect(step).toBe(15n * DEN);
    expect(clockAngle(p, t + DAY)).toBe(clockAngle(p, t));
  });
  it("reads half a turn at mean noon", () => {
    const noon = meanNoon(p);
    const angle = (15n * noon + 10_125n * (2n * p.column + 1n)) % (TURN * DEN);
    expect(angle).toBe((TURN / 2n) * DEN);
  });
  it("differs by 240 seconds per degree of longitude", () => {
    const q = placeFromCell(p.cell ^ 1n);
    const seconds = Number(meanNoon(p) - meanNoon(q)) / Number(DEN);
    expect(seconds).toBeCloseTo((q.lon - p.lon) * 240, 6);
  });
  it("gives lighthouse its exact angle at 2026-12-25T00:00:00Z", () => {
    const angle = clockAngle(at("lighthouse"), BigInt(Date.UTC(2026, 11, 25) / 1000));
    expect([angle, DEN]).toEqual([55_502_546_625n, 524_288n]);
  });
  it("formats an angle", () => expect(angleToDms((3600n + 61n) * DEN + DEN / 2n)).toBe("1° 01′ 01.500″"));
});

describe("address fragment", () => {
  it("keeps the word and the section together", () => {
    expect(fragment("ocean", "limits")).toBe("#word=ocean&section=limits");
    for (const w of ["ocean", "café", "雨"]) expect(readFragment(fragment(w, "limits"))).toEqual({ word: w, section: "limits" });
  });
  it("still opens links that only name a word", () => expect(readFragment("#word=ocean")).toEqual({ word: "ocean" }));
  it("ignores what it does not know", () => {
    for (const h of ["", "#", "#word=two+words", "#word=%E0%A4%A", "#section=nope"]) expect(readFragment(h)).toEqual({});
  });
});

describe("ladder", () => {
  it("matches the published count chain and the 3210 example", () => {
    expect(rungs(8).map((r) => r.t)).toEqual([1n, 8n, 63n, 496n, 3905n, 30744n, 242047n, 1905632n]);
    expect(ladderReceipt(3210n, 4).steps.map((s) => s.carried)).toEqual([234n, 45n, 5n, 0n]);
  });
  it("width 3 has exactly 496 legal words, in order, ending at 766", () => {
    const words = Array.from({ length: 496 }, (_, i) => ladderReceipt(BigInt(i), 3).word);
    expect(new Set(words).size).toBe(496);
    expect(words.at(-1)).toBe("766");
    expect([...words].sort()).toEqual(words);
    let legal = 0;
    for (let a = 0; a < 512; a++) if (isLegalWord(a.toString(8).padStart(3, "0"))) legal++;
    expect(legal).toBe(496);
  });
  it("covers all 49-bit cells with a checked receipt", () => {
    for (const v of [0n, (1n << 49n) - 1n, at("turtle").cell]) {
      const r = ladderReceipt(v);
      expect([r.sums, r.legal, r.pell, r.word.length]).toEqual([true, true, true, WIDTH]);
    }
  });
});

describe("gateway copies", () => {
  afterEach(() => vi.unstubAllGlobals());
  const body = new TextEncoder().encode("same bytes");
  const run = (impl: () => Promise<Response>) => {
    vi.stubGlobal("fetch", vi.fn(impl));
    return fetchCopy(GATEWAYS[0], "cid", sha(body), new AbortController().signal);
  };
  it("accepts matching bytes and flags altered ones", async () => {
    expect(await run(async () => new Response(body))).toMatchObject({ state: "done", match: true });
    expect(await run(async () => new Response(flipOneBit(body) as Uint8Array<ArrayBuffer>))).toMatchObject({ state: "done", match: false });
  });
  it("reports errors instead of guessing", async () => {
    expect(await run(async () => new Response("", { status: 429 }))).toMatchObject({ state: "failed", reason: expect.stringContaining("429") });
    expect(await run(async () => { throw new TypeError("x"); })).toMatchObject({ state: "failed" });
  });
  it("one flipped bit is a different file", () => {
    expect(sameBytes(body, flipOneBit(body))).toBe(false);
    expect(sameBytes(body, body.slice())).toBe(true);
  });
});
