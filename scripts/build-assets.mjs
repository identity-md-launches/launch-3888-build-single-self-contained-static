// Regenerates src/data/land.json (coastlines) and public/tiling.svg (Penrose P3). Run: npm run assets
import { readFileSync, writeFileSync } from "node:fs";
import { feature } from "topojson-client";

// Natural Earth 1:110m land (public domain), moved from WGS84 latitude to latitude on the sphere.
const topo = JSON.parse(readFileSync(new URL("../node_modules/world-atlas/land-110m.json", import.meta.url)));
const rad = Math.PI / 180, E2 = 0.00669437999014;
const onSphere = (lat) => (Math.abs(lat) >= 90 ? lat : Math.atan((1 - E2) * Math.tan(lat * rad)) / rad);
const r = (n) => Math.round(n * 10) / 10;
const land = feature(topo, topo.objects.land).features.flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates));
const coordinates = land.map((poly) => poly.map((ring) => {
  const pts = ring.map(([lon, lat]) => [r(lon), r(onSphere(lat))]);
  return pts.filter((p, i) => i === 0 || i === pts.length - 1 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
})).filter((poly) => poly[0].length >= 4);
writeFileSync(new URL("../src/data/land.json", import.meta.url), JSON.stringify({ type: "MultiPolygon", coordinates }));

// Penrose P3 by deflating Robinson triangles from a ten-triangle wheel, then joining mirrored pairs into rhombs.
const PHI = (1 + Math.sqrt(5)) / 2, W = 1600, H = 1200;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const wheel = 2600, centre = [W * 0.62, H * 0.42];
let tris = [];
for (let i = 0; i < 10; i++) {
  const p = [2 * i - 1, 2 * i + 1].map((k) => [centre[0] + wheel * Math.cos((k * Math.PI) / 10), centre[1] + wheel * Math.sin((k * Math.PI) / 10)]);
  tris.push([0, centre, ...(i % 2 ? p : p.reverse())]);
}
for (let k = 0; k < 6; k++) {
  tris = tris.flatMap(([kind, a, b, c]) => {
    if (kind === 0) { const p = mix(a, b, 1 / PHI); return [[0, c, p, b], [1, p, c, a]]; }
    const q = mix(b, a, 1 / PHI), s = mix(b, c, 1 / PHI);
    return [[1, s, c, a], [1, q, s, b], [0, s, q, a]];
  });
}
const thick = ["#4B5BD6", "#059669", "#0EA5E9", "#6D7BE8", "#10B981"], thin = ["#E8643A", "#F0855F", "#E8643A", "#4B5BD6", "#F0855F"];
const byFill = new Map(), seen = new Set();
let count = 0;
for (const [kind, a, b, c] of tris) {
  const d = [b[0] + c[0] - a[0], b[1] + c[1] - a[1]], m = mix(b, c, 0.5);
  const key = m.map((v) => Math.round(v)).join();
  if (seen.has(key)) continue;
  seen.add(key);
  const pts = [a, b, d, c];
  if (pts.every((p) => p[0] < 0) || pts.every((p) => p[0] > W) || pts.every((p) => p[1] < 0) || pts.every((p) => p[1] > H)) continue;
  const turn = Math.round((Math.atan2(d[1] - a[1], d[0] - a[0]) / Math.PI) * 10 + 20) % 5;
  const fill = (kind ? thick : thin)[turn];
  byFill.set(fill, (byFill.get(fill) ?? "") + `M${pts.map((p) => p.map((v) => Math.round(v)).join(",")).join("L")}Z`);
  count++;
}
const all = [...byFill.values()].join("");
writeFileSync(new URL("../public/tiling.svg", import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="#ECEADF"/>` +
  [...byFill].map(([f, d]) => `<path fill="${f}" fill-opacity=".82" d="${d}"/>`).join("") +
  `<path fill="none" stroke="#141414" stroke-width="2.5" stroke-linejoin="round" d="${all}"/></svg>\n`);
console.log(`${count} rhombs, ${coordinates.length} land polygons`);
