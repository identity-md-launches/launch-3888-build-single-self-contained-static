/**
 * The constant-rate solar clock: 15 arcseconds per second everywhere, 240 seconds per degree of longitude.
 * Angles are exact integers over 2^19 arcseconds. POSIX seconds carry no leap seconds, so none appear here.
 */
import type { Place } from "./sphere";

export const DAY = 86_400n;
export const TURN = 1_296_000n; // arcseconds
export const DEN = 1n << 19n;

const mod = (a: bigint, m: bigint) => ((a % m) + m) % m;

/** Longitude east in arcseconds, times 2^19: 1,296,000 * (2c+1) / 2^26 = 10125 * (2c+1) / 2^19. */
export const longitudeArcsec = (p: Place): bigint => 10_125n * (2n * p.column + 1n);

/** Clock angle at a whole UTC second, times 2^19. 0 is local mean midnight, half a turn is mean noon. */
export function clockAngle(p: Place, unixSeconds: bigint): bigint {
  return mod(15n * mod(unixSeconds, DAY) * DEN + longitudeArcsec(p), TURN * DEN);
}

/** UTC second of day, times 2^19, when the mean sun crosses this place's meridian. */
export function meanNoon(p: Place): bigint {
  // 675 * (2c+1) / 2^19 seconds of longitude, i.e. 240 s per degree.
  return mod(43_200n * DEN - 675n * (2n * p.column + 1n), DAY * DEN);
}

export const secondsToHms = (s: number): string => {
  const t = ((Math.floor(s) % 86_400) + 86_400) % 86_400;
  return [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60].map((n) => String(n).padStart(2, "0")).join(":");
};

export const angleToDms = (angle: bigint): string => {
  const whole = Number(angle / DEN);
  const milli = Math.floor((Number(angle % DEN) / Number(DEN)) * 1000);
  const deg = Math.floor(whole / 3600);
  const min = Math.floor(whole / 60) % 60;
  return `${deg}° ${String(min).padStart(2, "0")}′ ${String(whole % 60).padStart(2, "0")}.${String(milli).padStart(3, "0")}″`;
};
