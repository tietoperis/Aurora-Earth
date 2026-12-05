import { describe, expect, it } from 'vitest';
import { solarParameters, subsolarPoint, wrapLongitude } from './sun';

describe('solar position', () => {
  it('declination is ~0 at the March 2024 equinox (2024-03-20 03:06 UTC)', () => {
    const { declination } = solarParameters(new Date('2024-03-20T03:06:00Z'));
    expect(Math.abs(declination)).toBeLessThan(0.02);
  });

  it('declination is ~+23.44 at the June 2025 solstice (2025-06-21 02:42 UTC)', () => {
    const { declination } = solarParameters(new Date('2025-06-21T02:42:00Z'));
    expect(declination).toBeGreaterThan(23.42);
    expect(declination).toBeLessThan(23.45);
  });

  it('declination is ~-23.44 at the December 2026 solstice (2026-12-21 20:50 UTC)', () => {
    const { declination } = solarParameters(new Date('2026-12-21T20:50:00Z'));
    expect(declination).toBeLessThan(-23.42);
    expect(declination).toBeGreaterThan(-23.45);
  });

  it('equation of time matches known values (Nov 3 ≈ +16.4 min, Feb 11 ≈ -14.2 min)', () => {
    expect(solarParameters(new Date('2025-11-03T12:00:00Z')).equationOfTime).toBeCloseTo(16.4, 0);
    expect(solarParameters(new Date('2025-02-11T12:00:00Z')).equationOfTime).toBeCloseTo(-14.2, 0);
  });

  it('subsolar longitude is near 0 at 12:00 UTC, offset by the equation of time', () => {
    const p = subsolarPoint(new Date('2025-11-03T12:00:00Z'));
    // EoT +16.4 min -> Sun crosses the meridian 16.4 min early -> subsolar point 4.1 deg west.
    expect(p.lon).toBeCloseTo(-4.1, 1);
  });

  it('subsolar longitude moves 15 deg west per hour', () => {
    const a = subsolarPoint(new Date('2026-06-01T06:00:00Z'));
    const b = subsolarPoint(new Date('2026-06-01T07:00:00Z'));
    expect(wrapLongitude(a.lon - b.lon)).toBeCloseTo(15, 1);
    // 06:00 UTC -> 90 E minus EoT/4 (EoT ≈ +2.2 min on June 1) ≈ 89.45 E
    expect(a.lon).toBeCloseTo(89.45, 0);
  });

  it('wraps longitudes into [-180, 180)', () => {
    expect(wrapLongitude(190)).toBe(-170);
    expect(wrapLongitude(-190)).toBe(170);
    expect(wrapLongitude(180)).toBe(-180);
  });
});
