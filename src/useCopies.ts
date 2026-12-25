import { useEffect, useState } from "react";
import type { PinnedObject } from "./lib/catalog";
import { fetchCopy, GATEWAYS, type Copy } from "./lib/gateways";
import { toHex } from "./lib/sphere";

export type Copies = Record<string, Copy>;
const LOADING: Copies = Object.fromEntries(GATEWAYS.map((g) => [g.id, { state: "loading" }]));

/** Asks every gateway for the same CID at once. A new file or a new round cancels the last one. */
export function useCopies(object: PinnedObject, round: number): Copies {
  const key = `${object.cid} ${round}`;
  const [result, setResult] = useState({ key, copies: LOADING });
  useEffect(() => {
    const abort = new AbortController();
    setResult({ key, copies: LOADING });
    const expected = toHex(object.digest);
    for (const g of GATEWAYS) {
      fetchCopy(g, object.cid, expected, abort.signal).then(
        (copy) => { if (!abort.signal.aborted) setResult((r) => ({ key, copies: { ...r.copies, [g.id]: copy } })); },
        () => { /* cancelled by a newer request */ },
      );
    }
    return () => abort.abort();
  }, [key, object]);
  return result.key === key ? result.copies : LOADING;
}
