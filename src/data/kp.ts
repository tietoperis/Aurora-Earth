import { parseUtcTimestamp } from './ovation';

/**
 * NOAA SWPC planetary K-index (3-hourly), products/noaa-planetary-k-index.json.
 * Current format: [{ "time_tag": "2026-12-05T15:00:00", "Kp": 2.33, "a_running": 9, "station_count": 8 }, ...]
 * time_tag has no zone designator and is UTC; it marks the start of the 3-hour interval.
 * The legacy array-of-arrays format (header row + string rows) is also accepted.
 */

export interface KpReading {
  kp: number;
  /** Start of the 3-hour interval, UTC. */
  intervalStart: Date;
}

export class KpValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'KpValidationError';
  }
}

const MAX_ROWS = 10_000;

function readRow(row: unknown, header: string[] | null): { time: unknown; kp: unknown } | null {
  if (header && Array.isArray(row)) {
    const ti = header.indexOf('time_tag');
    const ki = header.findIndex((h) => h.toLowerCase() === 'kp');
    if (ti < 0 || ki < 0) return null;
    const kpRaw: unknown = row[ki];
    return { time: row[ti], kp: typeof kpRaw === 'string' ? Number(kpRaw) : kpRaw };
  }
  if (typeof row === 'object' && row !== null && !Array.isArray(row)) {
    const r = row as Record<string, unknown>;
    return { time: r['time_tag'], kp: r['Kp'] ?? r['kp'] };
  }
  return null;
}

/** Returns the most recent valid Kp reading, or throws if none can be validated. */
export function validateKp(raw: unknown, now: Date = new Date()): KpReading {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_ROWS) {
    throw new KpValidationError('payload is not a non-empty array');
  }

  let header: string[] | null = null;
  let rows: unknown[] = raw;
  const first: unknown = raw[0];
  if (Array.isArray(first) && first.every((h) => typeof h === 'string') && first.includes('time_tag')) {
    header = first as string[];
    rows = raw.slice(1);
  }

  let latest: KpReading | null = null;
  for (const row of rows) {
    const parsed = readRow(row, header);
    if (!parsed) continue;
    const time = parseUtcTimestamp(parsed.time);
    const kp = parsed.kp;
    if (!time || typeof kp !== 'number' || !Number.isFinite(kp) || kp < 0 || kp > 9) continue;
    if (time.getTime() > now.getTime() + 3 * 3600_000) continue; // ignore future-dated rows
    if (!latest || time > latest.intervalStart) latest = { kp, intervalStart: time };
  }

  if (!latest) throw new KpValidationError('no valid Kp rows');
  return latest;
}
