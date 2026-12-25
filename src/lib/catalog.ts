import raw from "../data/objects.json";
import { digestOfCid } from "./cid";
import { distance, placeFromHash, type Place } from "./sphere";

export interface PinnedObject {
  title: string; type: string; size: number; cid: string; source: string;
  digest: Uint8Array; place: Place;
}

/** Each file stands where its own SHA-256 puts it, by the same rule that places a word. */
export const OBJECTS: PinnedObject[] = raw.map((o) => {
  const digest = digestOfCid(o.cid);
  return { ...o, digest, place: placeFromHash(digest) };
});

export function nearestObject(place: Place): { object: PinnedObject; metres: number } {
  let best = { object: OBJECTS[0]!, metres: Infinity };
  for (const object of OBJECTS) {
    const metres = distance(place, object.place);
    if (metres < best.metres || (metres === best.metres && object.cid < best.object.cid)) best = { object, metres };
  }
  return best;
}
