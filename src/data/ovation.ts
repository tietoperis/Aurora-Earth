/**
 * NOAA SWPC OVATION Prime aurora forecast: types and strict validation.
 *
 * Payload (as of 2026): {
 *   "Observation Time": ISO-8601 UTC,
 *   "Forecast Time":    ISO-8601 UTC (≈ 30–90 min after observation),
 *   "Data Format":      "[Longitude, Latitude, Aurora]",
 *   "coordinates":      [[lon 0..359, lat -90..90, value 0..100], ...]  (360 x 181 = 65 160 rows)
 *   ...unknown extra keys are ignored
 * }
 * `value` is the forecast probability (%) of visible aurora, not a measured brightness.
 */

export const GRID_WIDTH = 360; // longitudes 0..359 E
export const GRID_HEIGHT = 181; // latitudes -90..90
export const GRID_SIZE = GRID_WIDTH * GRID_HEIGHT;

export interface OvationSnapshot {
  observationTime: Date;
  forecastTime: Date;
  /** Row-major, index = (lat + 90) * 360 + lon; values 0..100 (percent). */
  grid: Uint8Array;
  peakNorth: number;
  peakSouth: number;
}

export class OvationValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OvationValidationError';
  }
}

const MAX_FUTURE_MS = 24 * 3600_000; // timestamps more than a day ahead are not plausible

export function parseUtcTimestamp(value: unknown): Date | null {
  if (typeof value !== 'string' || value.length > 40) return null;
  // Require an ISO-like shape; treat zone-less timestamps as UTC (NOAA convention).
  if (!/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/.test(value)) return null;
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
  const iso = value.replace(' ', 'T') + (hasZone ? '' : 'Z');
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function validateOvation(raw: unknown, now: Date = new Date()): OvationSnapshot {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new OvationValidationError('payload is not an object');
  }
  const obj = raw as Record<string, unknown>;

  const observationTime = parseUtcTimestamp(obj['Observation Time']);
  const forecastTime = parseUtcTimestamp(obj['Forecast Time']);
  if (!observationTime || !forecastTime) throw new OvationValidationError('invalid timestamps');
  if (forecastTime.getTime() - now.getTime() > MAX_FUTURE_MS) {
    throw new OvationValidationError('forecast time implausibly far in the future');
  }

  const format = obj['Data Format'];
  if (format !== undefined && (typeof format !== 'string' || !/longitude.*latitude.*aurora/i.test(format))) {
    throw new OvationValidationError('unexpected data format');
  }

  const coords = obj['coordinates'];
  if (!Array.isArray(coords) || coords.length !== GRID_SIZE) {
    throw new OvationValidationError('unexpected coordinate count');
  }

  const grid = new Uint8Array(GRID_SIZE);
  const seen = new Uint8Array(GRID_SIZE);
  let peakNorth = 0;
  let peakSouth = 0;

  for (let i = 0; i < coords.length; i++) {
    const row: unknown = coords[i];
    if (!Array.isArray(row) || row.length !== 3) throw new OvationValidationError(`bad row ${i}`);
    const [lon, lat, value] = row as unknown[];
    if (
      !Number.isInteger(lon) || !Number.isInteger(lat) ||
      typeof value !== 'number' || !Number.isFinite(value)
    ) {
      throw new OvationValidationError(`non-numeric row ${i}`);
    }
    const lo = lon as number;
    const la = lat as number;
    if (lo < 0 || lo > 359 || la < -90 || la > 90 || value < 0 || value > 100) {
      throw new OvationValidationError(`out-of-range row ${i}`);
    }
    const idx = (la + 90) * GRID_WIDTH + lo;
    if (seen[idx]) throw new OvationValidationError(`duplicate cell at row ${i}`);
    seen[idx] = 1;
    const v = Math.round(value);
    grid[idx] = v;
    if (la > 0 && v > peakNorth) peakNorth = v;
    if (la < 0 && v > peakSouth) peakSouth = v;
  }

  return { observationTime, forecastTime, grid, peakNorth, peakSouth };
}

/** Peak values for a grid (used when restoring from cache). */
export function gridPeaks(grid: Uint8Array): { peakNorth: number; peakSouth: number } {
  let peakNorth = 0;
  let peakSouth = 0;
  for (let la = 0; la < GRID_HEIGHT; la++) {
    const lat = la - 90;
    for (let lo = 0; lo < GRID_WIDTH; lo++) {
      const v = grid[la * GRID_WIDTH + lo] ?? 0;
      if (lat > 0 && v > peakNorth) peakNorth = v;
      if (lat < 0 && v > peakSouth) peakSouth = v;
    }
  }
  return { peakNorth, peakSouth };
}
