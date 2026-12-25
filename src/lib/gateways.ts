import { hashBytes, toHex } from "./sphere.ts";

/** Four operators from the IPFS project's public gateway checker that answered a plain cross-origin fetch. */
export const GATEWAYS = [
  { id: "filebase", name: "Filebase", host: "ipfs.filebase.io" },
  { id: "orbitor", name: "Orbitor", host: "ipfs.orbitor.dev" },
  { id: "pinata", name: "Pinata", host: "gateway.pinata.cloud" },
  { id: "4everland", name: "4EVERLAND", host: "4everland.io" },
] as const;
export type Gateway = (typeof GATEWAYS)[number];
export const TIMEOUT_MS = 25_000;
export const MAX_BYTES = 1_048_576;

export const gatewayUrl = (g: Gateway, cid: string) => `https://${g.host}/ipfs/${cid}`;

export type Copy =
  | { state: "loading" }
  | { state: "done"; bytes: Uint8Array; sha: string; match: boolean; ms: number }
  | { state: "failed"; reason: string };

export async function fetchCopy(g: Gateway, cid: string, expected: string, signal: AbortSignal): Promise<Copy> {
  const started = performance.now();
  const own = new AbortController();
  const stop = () => own.abort();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; stop(); }, TIMEOUT_MS);
  signal.addEventListener("abort", stop);
  try {
    const res = await fetch(gatewayUrl(g, cid), {
      cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
      signal: own.signal,
    });
    if (!res.ok) {
      return { state: "failed", reason: res.status === 429 ? "Busy: too many requests (429)" : `Gateway answered with error ${res.status}` };
    }
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length > MAX_BYTES) return { state: "failed", reason: "Reply is larger than any pinned file" };
    const sha = toHex(hashBytes(bytes));
    return { state: "done", bytes, sha, match: sha === expected, ms: Math.round(performance.now() - started) };
  } catch (e) {
    if (signal.aborted) throw e;
    return { state: "failed", reason: timedOut ? `No answer in ${TIMEOUT_MS / 1000} seconds` : "Unreachable, or it blocked this browser" };
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", stop);
  }
}

export const sameBytes = (a: Uint8Array, b: Uint8Array): boolean => a.length === b.length && a.every((v, i) => v === b[i]);

/** A copy with the lowest bit of its middle byte flipped. */
export function flipOneBit(bytes: Uint8Array): Uint8Array {
  const out = bytes.slice();
  const i = out.length >> 1;
  out[i] = (out[i] ?? 0) ^ 1;
  return out;
}
