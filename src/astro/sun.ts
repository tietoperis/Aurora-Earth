/**
 * Low-precision solar position (NOAA Solar Calculator / Meeus, "Astronomical Algorithms").
 * Accuracy is ~0.01 deg in declination and a few seconds in the equation of time for dates
 * within a few centuries of J2000 — far better than needed for day/night shading.
 */

const DEG = Math.PI / 180;
const MS_PER_DAY = 86_400_000;

export interface SubsolarPoint {
  /** Geographic latitude of the subsolar point = solar declination, degrees (-23.44..23.44). */
  lat: number;
  /** Geographic longitude of the subsolar point, degrees east, normalised to [-180, 180). */
  lon: number;
}

export function julianDay(date: Date): number {
  return date.getTime() / MS_PER_DAY + 2440587.5;
}

export function wrapLongitude(lon: number): number {
  const wrapped = ((((lon + 180) % 360) + 360) % 360) - 180;
  return wrapped;
}

/** Solar declination (deg) and equation of time (minutes) for an instant. */
export function solarParameters(date: Date): { declination: number; equationOfTime: number } {
  const T = (julianDay(date) - 2451545.0) / 36525; // Julian centuries since J2000.0

  const L0 = (((280.46646 + T * (36000.76983 + T * 0.0003032)) % 360) + 360) % 360; // mean longitude
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T); // mean anomaly
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T); // orbit eccentricity
  const Mr = M * DEG;

  const C =
    Math.sin(Mr) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
    Math.sin(2 * Mr) * (0.019993 - 0.000101 * T) +
    Math.sin(3 * Mr) * 0.000289; // equation of centre

  const trueLongitude = L0 + C;
  const omega = 125.04 - 1934.136 * T;
  const apparentLongitude = trueLongitude - 0.00569 - 0.00478 * Math.sin(omega * DEG);

  const meanObliquity = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const obliquity = meanObliquity + 0.00256 * Math.cos(omega * DEG);

  const declination =
    Math.asin(Math.sin(obliquity * DEG) * Math.sin(apparentLongitude * DEG)) / DEG;

  const y = Math.tan((obliquity / 2) * DEG) ** 2;
  const L0r = L0 * DEG;
  const equationOfTime =
    (4 / DEG) *
    (y * Math.sin(2 * L0r) -
      2 * e * Math.sin(Mr) +
      4 * e * y * Math.sin(Mr) * Math.cos(2 * L0r) -
      0.5 * y * y * Math.sin(4 * L0r) -
      1.25 * e * e * Math.sin(2 * Mr));

  return { declination, equationOfTime };
}

/** Point on Earth where the Sun is at the zenith at the given instant. */
export function subsolarPoint(date: Date): SubsolarPoint {
  const { declination, equationOfTime } = solarParameters(date);
  const msIntoDay = ((date.getTime() % MS_PER_DAY) + MS_PER_DAY) % MS_PER_DAY;
  const utcMinutes = msIntoDay / 60_000;
  // Local apparent solar noon happens where (UTC minutes + 4*lon + EoT) = 720.
  const lon = wrapLongitude(-(utcMinutes - 720 + equationOfTime) / 4);
  return { lat: declination, lon };
}

/** Geometric solar elevation (deg above the horizon, no refraction) at a place and instant. */
export function solarElevation(date: Date, latDeg: number, lonDeg: number): number {
  const s = subsolarPoint(date);
  const lat = latDeg * DEG;
  const dec = s.lat * DEG;
  const dLon = (lonDeg - s.lon) * DEG;
  const cosZenith = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(dLon);
  return Math.asin(Math.min(1, Math.max(-1, cosZenith))) / DEG;
}

export type SkyState = 'daylight' | 'twilight' | 'dark';

/**
 * Daylight: Sun above the horizon (upper limb, incl. refraction ≈ -0.833 deg).
 * Twilight: Sun 0.833–12 deg below — only bright aurora shows. Dark: Sun more than 12 deg below.
 */
export function skyState(sunElevationDeg: number): SkyState {
  if (sunElevationDeg > -0.833) return 'daylight';
  if (sunElevationDeg > -12) return 'twilight';
  return 'dark';
}
