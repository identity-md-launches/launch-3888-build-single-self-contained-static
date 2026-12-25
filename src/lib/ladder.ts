/**
 * The ladder. Weights follow the Pell orbit of 4 + sqrt(15): t = 1, 8, 63, 496, 3905, ...
 * A cell index is written greedily in those weights, largest first. That spelling is unique,
 * so the digits are a canonical path back to the cell.
 */
import { SURFACE_BITS } from "./sphere";

export interface Rung { n: number; x: bigint; t: bigint }
export interface Step { weight: bigint; digit: number; carried: bigint }
export interface LadderReceipt { value: bigint; word: string; steps: Step[]; sums: boolean; legal: boolean; pell: boolean }

/** (x, t) -> (4x + 15t, x + 4t), starting at n = 1. */
export function rungs(count: number): Rung[] {
  const out: Rung[] = [];
  let x = 4n, t = 1n;
  for (let n = 1; n <= count; n++) {
    out.push({ n, x, t });
    [x, t] = [4n * x + 15n * t, x + 4n * t];
  }
  return out;
}

/** Smallest width whose greedy words cover every 49-bit cell: t(width + 1) >= 2^49. */
export const WIDTH = (() => {
  const limit = 1n << BigInt(SURFACE_BITS);
  let w = 1;
  while (rungs(w + 1)[w]!.t < limit) w++;
  return w;
})();
const LADDER = rungs(WIDTH);

/** Two sevens separated only by sixes can never appear in a greedy word. */
export const isLegalWord = (word: string): boolean => /^[0-7]*$/.test(word) && !/76*7/.test(word);

export function ladderReceipt(value: bigint, width = WIDTH): LadderReceipt {
  const rs = width === WIDTH ? LADDER : rungs(width);
  if (value < 0n || value >= rungs(width + 1)[width]!.t) throw new RangeError("value does not fit this width");
  let rest = value;
  const steps = [...rs].reverse().map(({ t }): Step => {
    const digit = Number(rest / t);
    rest %= t;
    return { weight: t, digit, carried: rest };
  });
  const word = steps.map((s) => s.digit).join("");
  return {
    value, word, steps,
    sums: steps.reduce((a, s) => a + s.weight * BigInt(s.digit), 0n) === value,
    legal: isLegalWord(word),
    pell: rs.every(({ x, t }) => x * x - 15n * t * t === 1n),
  };
}
