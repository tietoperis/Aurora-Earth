/**
 * Viewer location for the local aurora readout.
 * Positions are snapped to the 1-degree OVATION grid as soon as they are received, so a precise
 * position is never kept. Nothing here leaves the browser.
 */
import { GRID_HEIGHT, GRID_SIZE, GRID_WIDTH } from '../data/ovation';
import { wrapLongitude } from '../astro/sun';

export type LocationSource = 'device' | 'globe';

export interface GridLocation {
  /** Integer degrees, -90..90. */
  lat: number;
  /** Integer degrees east, -180..179. */
  lon: number;
  source: LocationSource;
}

export function snapToGrid(lat: number, lon: number, source: LocationSource): GridLocation | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90) return null;
  return {
    lat: Math.round(lat) || 0,
    lon: wrapLongitude(Math.round(lon)) || 0,
    source,
  };
}

/** OVATION value (forecast % of visible aurora) at a grid location. */
export function ovationValueAt(grid: Uint8Array, loc: Pick<GridLocation, 'lat' | 'lon'>): number | null {
  if (grid.length !== GRID_SIZE) return null;
  const row = loc.lat + 90;
  const col = ((loc.lon % GRID_WIDTH) + GRID_WIDTH) % GRID_WIDTH;
  if (!Number.isInteger(row) || row < 0 || row >= GRID_HEIGHT || !Number.isInteger(col)) return null;
  return grid[row * GRID_WIDTH + col] ?? null;
}
