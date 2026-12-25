/**
 * The name sphere. A 256-bit hash names one of 2^49 equal-area cells on the exact round sphere S^2.
 * Every decision here is integer arithmetic; floating point appears only in values marked "rounded".
 */
import { sha256 } from "@noble/hashes/sha2.js";

export const R = 6_371_009; // metres
const BAND_BITS = 24n;
const COLUMN_BITS = 25n;
export const SURFACE_BITS = 49;
const BANDS = 1n << BAND_BITS;
const COLUMNS = 1n << COLUMN_BITS;
/** WGS84 first eccentricity squared, used only to draw land and to link to an ordinary map. */
const E2 = 0.00669437999014;

export const LUNES = [
  { name: "Turtle", from: -60, to: 60 },
  { name: "Hat", from: 60, to: 180 },
  { name: "Spook", from: 180, to: 300 },
] as const;
export type LuneIndex = 0 | 1 | 2;

export type WordResult = { ok: true; word: string } | { ok: false; error: string };

/** One word: letters, digits, marks, inner hyphens and apostrophes. Case and Unicode form never matter. */
export function normalizeWord(input: string): WordResult {
  const word = input.normalize("NFC").trim().toLowerCase().normalize("NFC");
  if (!word) return { ok: false, error: "Type a word first, for example “lighthouse”." };
  if (/\s/u.test(word)) return { ok: false, error: "Use one word, with no spaces." };
  if ([...word].length > 64) return { ok: false, error: "Use a word of 64 characters or fewer." };
  if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N}'’\-]*$/u.test(word))
    return { ok: false, error: "Use only letters, digits, hyphens and apostrophes." };
  return { ok: true, word };
}

export const hashBytes = (bytes: Uint8Array): Uint8Array => sha256(bytes);
export const hashWord = (word: string): Uint8Array => sha256(new TextEncoder().encode(word));
export const toHex = (bytes: Uint8Array): string =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

export interface Place {
  /** 49-bit cell index: 24 bits of height band, then 25 bits of longitude column. */
  cell: bigint;
  band: bigint;
  column: bigint;
  lune: LuneIndex;
  /** Exact, terminating decimals. */
  zExact: string;
  lonExact: string;
  /** Rounded values for drawing and reading. */
  z: number;
  lon: number; // [-180, 180)
  lat: number; // on the sphere (geocentric)
  mapLat: number; // WGS84 geodetic latitude for ordinary maps
  xyz: [number, number, number]; // unit vector
}

/** Exact decimal text of num / 2^pow. */
export function dyadic(num: bigint, pow: bigint): string {
  const neg = num < 0n;
  const n = neg ? -num : num;
  const digits = (n * 5n ** pow).toString().padStart(Number(pow) + 1, "0"); // n/2^p = n*5^p/10^p
  const cut = digits.length - Number(pow);
  const frac = digits.slice(cut).replace(/0+$/, "");
  return `${neg ? "-" : ""}${digits.slice(0, cut)}${frac ? `.${frac}` : ""}`;
}

export function surfaceCell(hash: Uint8Array): bigint {
  let top = 0n;
  for (let i = 0; i < 7; i++) top = (top << 8n) | BigInt(hash[i] ?? 0);
  return top >> 7n; // first 49 of 56 bits
}

export function placeFromCell(cell: bigint): Place {
  if (cell < 0n || cell >= 1n << BigInt(SURFACE_BITS)) throw new RangeError("cell is outside 49 bits");
  const band = cell >> COLUMN_BITS;
  const column = cell & (COLUMNS - 1n);
  // Cell centre. Equal steps of z cut equal areas (Archimedes), so every cell has area 4*pi*R^2 / 2^49.
  const zNum = 2n * band + 1n - BANDS; // over 2^24
  const c = 2n * column + 1n; // turns east = c / 2^26
  // Lune k covers [-60 + 120k, 60 + 120k) degrees: floor(3 * (turn + 1/6)) mod 3. c is odd, so never a tie.
  const lune = Number(((6n * c + (1n << 26n)) / (1n << 27n)) % 3n) as LuneIndex;
  const signed = c >= 1n << 25n ? c - (1n << 26n) : c;
  const lonNum = 45n * signed; // degrees over 2^23
  const z = Number(zNum) / 2 ** 24;
  const lon = Number(lonNum) / 2 ** 23;
  const rho = Math.sqrt((1 - z) * (1 + z));
  const rad = (lon * Math.PI) / 180;
  const lat = (Math.asin(z) * 180) / Math.PI;
  return {
    cell, band, column, lune,
    zExact: dyadic(zNum, BAND_BITS),
    lonExact: dyadic(lonNum, 23n),
    z, lon, lat,
    mapLat: (Math.atan2(z, rho * (1 - E2)) * 180) / Math.PI,
    xyz: [rho * Math.cos(rad), rho * Math.sin(rad), z],
  };
}

export const placeFromHash = (hash: Uint8Array): Place => placeFromCell(surfaceCell(hash));

/** Great-circle distance in metres (rounded: float64). */
export function distance(a: Place, b: Place): number {
  const chord = Math.hypot(a.xyz[0] - b.xyz[0], a.xyz[1] - b.xyz[1], a.xyz[2] - b.xyz[2]);
  return 2 * R * Math.asin(Math.min(1, chord / 2));
}
