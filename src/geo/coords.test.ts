import { describe, expect, it } from 'vitest';
import { geographicToGeomagneticMatrix, GEOMAGNETIC_NORTH_POLE, latLonToVector, vectorToLatLon } from './coords';

describe('coordinates', () => {
  it('maps cardinal points to the documented axes', () => {
    const [x0, y0, z0] = latLonToVector(0, 0);
    expect(x0).toBeCloseTo(1);
    expect(y0).toBeCloseTo(0);
    expect(z0).toBeCloseTo(0);
    const [x1, , z1] = latLonToVector(0, 90);
    expect(x1).toBeCloseTo(0);
    expect(z1).toBeCloseTo(-1);
    expect(latLonToVector(90, 0)[1]).toBeCloseTo(1);
  });

  it('round-trips lat/lon', () => {
    for (const [lat, lon] of [[60.17, 24.94], [-33.9, 151.2], [64.1, -21.9], [0, 179.5]] as const) {
      const r = vectorToLatLon(latLonToVector(lat, lon));
      expect(r.lat).toBeCloseTo(lat, 6);
      expect(r.lon).toBeCloseTo(lon, 6);
    }
  });

  it('geomagnetic matrix sends the dipole pole to +Y and is orthonormal', () => {
    const m = geographicToGeomagneticMatrix();
    const p = latLonToVector(GEOMAGNETIC_NORTH_POLE.lat, GEOMAGNETIC_NORTH_POLE.lon);
    const y = m[3]! * p[0] + m[4]! * p[1] + m[5]! * p[2];
    expect(y).toBeCloseTo(1, 9);
    for (let r = 0; r < 3; r++) {
      const len = Math.hypot(m[r * 3]!, m[r * 3 + 1]!, m[r * 3 + 2]!);
      expect(len).toBeCloseTo(1, 9);
    }
  });
});
