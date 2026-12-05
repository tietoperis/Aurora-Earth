/**
 * Earth-fixed coordinate convention shared by TypeScript and GLSL.
 *
 *   +Y = geographic North Pole
 *   +X = (lat 0, lon 0)        — Gulf of Guinea
 *   -Z = (lat 0, lon 90 E)     — Indian Ocean
 *
 * This matches three.js SphereGeometry UVs for an equirectangular texture whose left edge is
 * 180 W, so u = (lon + 180) / 360 and v = (lat + 90) / 180.
 * GLSL inverse: lat = asin(n.y), lon = atan(-n.z, n.x).
 */

const DEG = Math.PI / 180;

export type Vec3 = [number, number, number];

export function latLonToVector(latDeg: number, lonDeg: number, radius = 1): Vec3 {
  const lat = latDeg * DEG;
  const lon = lonDeg * DEG;
  const c = Math.cos(lat);
  return [radius * c * Math.cos(lon), radius * Math.sin(lat), -radius * c * Math.sin(lon)];
}

export function vectorToLatLon(v: Vec3): { lat: number; lon: number } {
  const [x, y, z] = v;
  const r = Math.hypot(x, y, z);
  return { lat: Math.asin(y / r) / DEG, lon: Math.atan2(-z, x) / DEG };
}

/**
 * Geomagnetic (centred dipole) north pole, IGRF-14 epoch 2025.0 (approx.).
 * Used only to orient the synthetic curtain fine-structure along the auroral oval;
 * the aurora's location and intensity come from NOAA data.
 */
export const GEOMAGNETIC_NORTH_POLE = { lat: 80.8, lon: -72.7 } as const;

/**
 * Row-major 3x3 rotation taking Earth-fixed geographic vectors into a geomagnetic frame whose
 * +Y axis is the dipole north pole.
 */
export function geographicToGeomagneticMatrix(): number[] {
  const y = latLonToVector(GEOMAGNETIC_NORTH_POLE.lat, GEOMAGNETIC_NORTH_POLE.lon);
  // Pick X perpendicular to Y, in the plane of the pole's meridian.
  const geoNorth: Vec3 = [0, 1, 0];
  let x = cross(geoNorth, y);
  x = normalize(cross(y, x));
  const z = cross(x, y);
  return [...x, ...y, ...z];
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function normalize(a: Vec3): Vec3 {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
}
