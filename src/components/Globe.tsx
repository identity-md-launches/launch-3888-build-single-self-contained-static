import { geoGraticule, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import { useEffect, useMemo, useRef, useState } from "react";
import land from "../data/land.json";
import { LUNES, type Place } from "../lib/sphere";

const SIZE = 400;
const LAND = land as unknown as GeoJSON.MultiPolygon;
const GRID = geoGraticule().step([30, 30])();
const LUNE_SHAPES = LUNES.map(({ from, to }): GeoJSON.Polygon => ({
  type: "Polygon",
  coordinates: [[[from, -90], [from, 0], [from, 90], [to, 0], [from, -90]]],
}));

/** Turns the globe to a new centre. Jumps when the reader prefers reduced motion. */
function useCentre(target: [number, number], animate: boolean): [number, number] {
  const [centre, setCentre] = useState(target);
  const current = useRef(target);
  const [lon, lat] = target;
  useEffect(() => {
    const from = current.current;
    const set = (c: [number, number]) => { current.current = c; setCentre(c); };
    if (!animate || matchMedia("(prefers-reduced-motion: reduce)").matches) { set([lon, lat]); return; }
    const path = geoInterpolate(from, [lon, lat]);
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, now - start) / 600);
      set(t === 1 ? [lon, lat] : path(1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [lon, lat, animate]);
  return centre;
}

interface Props { place: Place; label: string; object?: Place; animate?: boolean }

export function Globe({ place, label, object, animate = false }: Props) {
  const [lon, lat] = useCentre([place.lon, place.lat], animate);
  const { path, pin, dot } = useMemo(() => {
    const projection = geoOrthographic().scale(SIZE / 2 - 6).translate([SIZE / 2, SIZE / 2]).rotate([-lon, -lat]).clipAngle(90).precision(0.4);
    const p = geoPath(projection);
    return {
      path: p,
      pin: p.centroid({ type: "Point", coordinates: [place.lon, place.lat] }),
      dot: object && p({ type: "Point", coordinates: [object.lon, object.lat] }) ? projection([object.lon, object.lat]) : null,
    };
  }, [lon, lat, place, object]);
  const route = object ? path({ type: "LineString", coordinates: [[place.lon, place.lat], [object.lon, object.lat]] }) : null;
  return (
    <svg className="globe" viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={label}>
      {LUNE_SHAPES.map((shape, i) => <path key={i} className={`lune-${i}`} d={path(shape) ?? ""} />)}
      <path className="grid" d={path(GRID) ?? ""} />
      <path className="land" d={path(LAND) ?? ""} />
      {LUNE_SHAPES.map((shape, i) => <path key={i} className="seam" d={path(shape) ?? ""} />)}
      <circle className="rim" cx={SIZE / 2} cy={SIZE / 2} r={SIZE / 2 - 6} />
      {route && <path className="route" d={route} />}
      {dot && <rect className="object-dot" x={dot[0] - 7} y={dot[1] - 7} width={14} height={14} />}
      {Number.isFinite(pin[0]) && <g className="pin"><circle cx={pin[0]} cy={pin[1]} r={13} /><circle cx={pin[0]} cy={pin[1]} r={5} /></g>}
    </svg>
  );
}
