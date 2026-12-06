/**
 * Fixed NOAA SWPC endpoints. These are compile-time constants: never build fetch URLs from user
 * input, query strings or storage. The CSP `connect-src` allows only this origin.
 */
export const NOAA_ORIGIN = 'https://services.swpc.noaa.gov';

export const OVATION_URL = `${NOAA_ORIGIN}/json/ovation_aurora_latest.json` as const;
export const KP_URL = `${NOAA_ORIGIN}/products/noaa-planetary-k-index.json` as const;

/** Target refresh cadence. NOAA updates the OVATION product roughly every 5 minutes. */
export const REFRESH_INTERVAL_MS = 5 * 60_000;
/** After this long without user interaction, poll at the slower idle interval. */
export const IDLE_AFTER_MS = 20 * 60_000;
export const IDLE_REFRESH_INTERVAL_MS = 15 * 60_000;
export const REQUEST_TIMEOUT_MS = 20_000;
/** Responses larger than this are rejected before parsing (OVATION is ~0.9 MB). */
export const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;
