import { describe, expect, it } from 'vitest';
import { GRID_SIZE, GRID_WIDTH } from '../data/ovation';
import { ovationValueAt, snapToGrid } from './location';
import { skyState, solarElevation } from '../astro/sun';

describe('snapToGrid', () => {
  it('rounds to whole degrees and wraps longitude into -180..179', () => {
    expect(snapToGrid(60.17, 24.94, 'device')).toEqual({ lat: 60, lon: 25, source: 'device' });
    expect(snapToGrid(-33.5, 179.6, 'globe')).toEqual({ lat: -33, lon: -180, source: 'globe' });
    expect(snapToGrid(0.2, -0.3, 'globe')).toEqual({ lat: 0, lon: 0, source: 'globe' });
  });

  it('rejects invalid input', () => {
    expect(snapToGrid(Number.NaN, 0, 'device')).toBeNull();
    expect(snapToGrid(91, 0, 'device')).toBeNull();
    expect(snapToGrid(0, Number.POSITIVE_INFINITY, 'device')).toBeNull();
  });
});

describe('ovationValueAt', () => {
  const grid = new Uint8Array(GRID_SIZE);
  // lat 65, lon 25 E -> row 155, col 25; lat 65, lon 20 W -> col 340
  grid[155 * GRID_WIDTH + 25] = 42;
  grid[155 * GRID_WIDTH + 340] = 17;
  grid[0] = 3; // lat -90, lon 0
  grid[GRID_SIZE - 1] = 9; // lat 90, lon 359 (= -1)

  it('indexes the row-major grid, mapping west longitudes to 0..359', () => {
    expect(ovationValueAt(grid, { lat: 65, lon: 25 })).toBe(42);
    expect(ovationValueAt(grid, { lat: 65, lon: -20 })).toBe(17);
    expect(ovationValueAt(grid, { lat: -90, lon: 0 })).toBe(3);
    expect(ovationValueAt(grid, { lat: 90, lon: -1 })).toBe(9);
  });

  it('returns null for an incomplete grid or out-of-range latitude', () => {
    expect(ovationValueAt(new Uint8Array(10), { lat: 0, lon: 0 })).toBeNull();
    expect(ovationValueAt(grid, { lat: 91, lon: 0 })).toBeNull();
  });
});

describe('solarElevation / skyState', () => {
  it('Sun is near the zenith at the subsolar point and far below on the antipode', () => {
    // 2025-06-21 ~12:00 UTC: subsolar ≈ 23.4 N, ≈ 0.4 E
    const d = new Date('2025-06-21T12:00:00Z');
    expect(solarElevation(d, 23.4, 0.4)).toBeGreaterThan(89);
    expect(solarElevation(d, -23.4, -179.6)).toBeLessThan(-89);
  });

  it('Helsinki at midnight in December is dark, at noon in June is daylight', () => {
    expect(skyState(solarElevation(new Date('2026-12-06T22:00:00Z'), 60, 25))).toBe('dark');
    expect(skyState(solarElevation(new Date('2026-06-21T10:00:00Z'), 60, 25))).toBe('daylight');
  });

  it('classifies twilight between -0.833 and -12 degrees', () => {
    expect(skyState(-0.5)).toBe('daylight');
    expect(skyState(-6)).toBe('twilight');
    expect(skyState(-12.5)).toBe('dark');
  });
});
