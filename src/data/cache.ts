import { GRID_SIZE, gridPeaks, parseUtcTimestamp, type OvationSnapshot } from './ovation';

/**
 * Last-good OVATION snapshot in localStorage, so the globe still shows the most recent forecast
 * (clearly labelled with its age) when NOAA is unreachable on page load.
 * Contents are re-validated on read; any problem simply discards the cache.
 */

const KEY = 'aurora-earth:ovation:v1';
const MAX_CACHE_AGE_MS = 7 * 24 * 3600_000;

export interface CachedOvation {
  snapshot: OvationSnapshot;
  fetchedAt: Date;
}

interface StoredShape {
  v: 1;
  observationTime: string;
  forecastTime: string;
  fetchedAt: string;
  grid: string; // base64 of GRID_SIZE bytes
}

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

function fromBase64(text: string): Uint8Array | null {
  try {
    const bin = atob(text);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

export function saveOvationCache(snapshot: OvationSnapshot, fetchedAt: Date): void {
  try {
    const stored: StoredShape = {
      v: 1,
      observationTime: snapshot.observationTime.toISOString(),
      forecastTime: snapshot.forecastTime.toISOString(),
      fetchedAt: fetchedAt.toISOString(),
      grid: toBase64(snapshot.grid),
    };
    localStorage.setItem(KEY, JSON.stringify(stored));
  } catch {
    // Storage unavailable or full: caching is best-effort.
  }
}

export function loadOvationCache(now: Date = new Date()): CachedOvation | null {
  try {
    const text = localStorage.getItem(KEY);
    if (!text || text.length > 200_000) return null;
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const s = parsed as Partial<StoredShape>;
    if (s.v !== 1 || typeof s.grid !== 'string') return null;

    const observationTime = parseUtcTimestamp(s.observationTime);
    const forecastTime = parseUtcTimestamp(s.forecastTime);
    const fetchedAt = parseUtcTimestamp(s.fetchedAt);
    if (!observationTime || !forecastTime || !fetchedAt) return null;
    if (now.getTime() - fetchedAt.getTime() > MAX_CACHE_AGE_MS) return null;

    const grid = fromBase64(s.grid);
    if (!grid || grid.length !== GRID_SIZE) return null;
    for (let i = 0; i < grid.length; i++) if ((grid[i] ?? 0) > 100) return null;

    return { snapshot: { observationTime, forecastTime, grid, ...gridPeaks(grid) }, fetchedAt };
  } catch {
    return null;
  }
}
