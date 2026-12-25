// Fetches every pinned file from every gateway and checks its SHA-256 against the CID. Run: npm run verify:cids
// Exits 1 if any file has fewer than two matching gateways.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const objects = JSON.parse(readFileSync(new URL("../src/data/objects.json", import.meta.url)));
const hosts = ["ipfs.filebase.io", "ipfs.orbitor.dev", "gateway.pinata.cloud", "4everland.io"];
const alphabet = "abcdefghijklmnopqrstuvwxyz234567";
const digestHex = (cid) => {
  const bits = [...cid.slice(1)].map((c) => alphabet.indexOf(c).toString(2).padStart(5, "0")).join("");
  const bytes = bits.match(/.{8}/g).map((b) => parseInt(b, 2).toString(16).padStart(2, "0")).join("");
  if (!bytes.startsWith("01551220") || bytes.length !== 72) throw new Error(`${cid} is not CIDv1 raw sha2-256`);
  return bytes.slice(8);
};
async function check(host, o) {
  try {
    const res = await fetch(`https://${host}/ipfs/${o.cid}`, { signal: AbortSignal.timeout(25_000), headers: { origin: "https://example.org" } });
    if (!res.ok) return `HTTP ${res.status}`;
    const body = Buffer.from(await res.arrayBuffer());
    const same = createHash("sha256").update(body).digest("hex") === digestHex(o.cid) && body.length === o.size;
    return same ? (res.headers.get("access-control-allow-origin") ? "ok" : "ok, no CORS") : "MISMATCH";
  } catch (e) { return e.name === "TimeoutError" ? "timeout" : "unreachable"; }
}
const table = Object.fromEntries(objects.map((o) => [o.cid, {}]));
await Promise.all(hosts.map(async (host) => {
  const queue = [...objects];
  await Promise.all(Array.from({ length: 6 }, async () => { for (let o; (o = queue.shift()); ) table[o.cid][host] = await check(host, o); }));
}));
let weak = 0;
for (const o of objects) {
  const row = hosts.map((h) => table[o.cid][h]);
  if (row.filter((r) => r === "ok").length < 2) weak++;
  console.log(`${o.cid}  ${digestHex(o.cid).slice(0, 8)}  ${row.map((r) => r.padEnd(11)).join(" ")} ${o.title}`);
}
console.log(`gateways, left to right: ${hosts.join(", ")}\n${objects.length - weak} of ${objects.length} files verified on two or more gateways`);
process.exitCode = weak ? 1 : 0;
