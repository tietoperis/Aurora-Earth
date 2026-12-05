import { describe, expect, it } from 'vitest';
import { GRID_SIZE, parseUtcTimestamp, validateOvation } from './ovation';
import { validateKp } from './kp';

const NOW = new Date('2026-12-05T18:00:00Z');

function makeOvation(overrides: Record<string, unknown> = {}) {
  const coordinates: number[][] = [];
  for (let lon = 0; lon < 360; lon++) {
    for (let lat = -90; lat <= 90; lat++) {
      coordinates.push([lon, lat, lat === 67 && lon === 20 ? 42 : lat === -70 ? 7 : 0]);
    }
  }
  return {
    'Observation Time': '2026-12-05T17:07:00Z',
    'Forecast Time': '2026-12-05T18:06:00Z',
    'Data Format': '[Longitude, Latitude, Aurora]',
    coordinates,
    type: 'MultiPoint',
    ...overrides,
  };
}

describe('validateOvation', () => {
  it('accepts a well-formed payload and indexes the grid correctly', () => {
    const s = validateOvation(makeOvation(), NOW);
    expect(s.grid.length).toBe(GRID_SIZE);
    expect(s.grid[(67 + 90) * 360 + 20]).toBe(42);
    expect(s.peakNorth).toBe(42);
    expect(s.peakSouth).toBe(7);
    expect(s.forecastTime.toISOString()).toBe('2026-12-05T18:06:00.000Z');
  });

  it.each([
    ['non-object', null],
    ['array', []],
    ['missing coordinates', makeOvation({ coordinates: undefined })],
    ['short grid', makeOvation({ coordinates: [[0, 0, 1]] })],
    ['bad timestamp', makeOvation({ 'Forecast Time': 'yesterday' })],
    ['far-future timestamp', makeOvation({ 'Forecast Time': '2027-01-01T00:00:00Z' })],
    ['unexpected format', makeOvation({ 'Data Format': '[Something, Else]' })],
  ])('rejects %s', (_name, payload) => {
    expect(() => validateOvation(payload, NOW)).toThrow();
  });

  it('rejects out-of-range values and duplicate cells', () => {
    const bad = makeOvation();
    (bad.coordinates as number[][])[5] = [0, -85, 101];
    expect(() => validateOvation(bad, NOW)).toThrow();

    const dup = makeOvation();
    (dup.coordinates as number[][])[1] = [0, -90, 3];
    expect(() => validateOvation(dup, NOW)).toThrow();

    const str = makeOvation();
    (str.coordinates as unknown[])[2] = ['0', '-88', '5'];
    expect(() => validateOvation(str, NOW)).toThrow();
  });
});

describe('parseUtcTimestamp', () => {
  it('treats zone-less timestamps as UTC and rejects junk', () => {
    expect(parseUtcTimestamp('2026-12-05T15:00:00')?.toISOString()).toBe('2026-12-05T15:00:00.000Z');
    expect(parseUtcTimestamp('2026-12-05 15:00:00')?.toISOString()).toBe('2026-12-05T15:00:00.000Z');
    expect(parseUtcTimestamp('<script>')).toBeNull();
    expect(parseUtcTimestamp(12345)).toBeNull();
  });
});

describe('validateKp', () => {
  it('returns the latest valid row from the object format', () => {
    const r = validateKp(
      [
        { time_tag: '2026-12-05T09:00:00', Kp: 3.33, a_running: 18, station_count: 8 },
        { time_tag: '2026-12-05T12:00:00', Kp: 2.67, a_running: 12, station_count: 8 },
        { time_tag: '2026-12-05T15:00:00', Kp: 'bad', a_running: 12, station_count: 8 },
      ],
      NOW,
    );
    expect(r.kp).toBe(2.67);
    expect(r.intervalStart.toISOString()).toBe('2026-12-05T12:00:00.000Z');
  });

  it('accepts the legacy array-of-arrays format', () => {
    const r = validateKp(
      [
        ['time_tag', 'Kp', 'a_running', 'station_count'],
        ['2026-12-05 12:00:00.000', '4.00', '27', '8'],
      ],
      NOW,
    );
    expect(r.kp).toBe(4);
  });

  it('rejects payloads without valid rows', () => {
    expect(() => validateKp([], NOW)).toThrow();
    expect(() => validateKp({}, NOW)).toThrow();
    expect(() => validateKp([{ time_tag: '2026-12-05T12:00:00', Kp: 12 }], NOW)).toThrow();
  });
});
