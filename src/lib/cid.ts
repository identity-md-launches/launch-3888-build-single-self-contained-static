/** CIDv1, raw codec, sha2-256: the CID is the file's SHA-256 with a four-byte prefix, in base32. */
const ALPHABET = "abcdefghijklmnopqrstuvwxyz234567";
const PREFIX = [0x01, 0x55, 0x12, 0x20] as const; // v1, raw, sha2-256, 32 bytes

export function digestOfCid(cid: string): Uint8Array {
  if (cid[0] !== "b") throw new Error("Expected a base32 CIDv1");
  const out: number[] = [];
  let buffer = 0, bits = 0;
  for (const ch of cid.slice(1)) {
    const v = ALPHABET.indexOf(ch);
    if (v < 0) throw new Error("Not base32");
    buffer = (buffer << 5) | v;
    bits += 5;
    if (bits >= 8) { bits -= 8; out.push((buffer >> bits) & 255); buffer &= (1 << bits) - 1; }
  }
  if (out.length !== 36 || PREFIX.some((b, i) => out[i] !== b)) throw new Error("Expected CIDv1 raw sha2-256");
  return Uint8Array.from(out.slice(4));
}

export function cidOfDigest(digest: Uint8Array): string {
  let text = "b", buffer = 0, bits = 0;
  for (const byte of [...PREFIX, ...digest]) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) { bits -= 5; text += ALPHABET[(buffer >> bits) & 31]; buffer &= (1 << bits) - 1; }
  }
  return bits ? text + ALPHABET[(buffer << (5 - bits)) & 31] : text;
}
