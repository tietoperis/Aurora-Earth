import { useEffect, useState } from 'react';
import { IDLE_AFTER_MS, IDLE_REFRESH_INTERVAL_MS, KP_URL, OVATION_URL, REFRESH_INTERVAL_MS } from './endpoints';
import { fetchJson } from './http';
import { validateOvation, type OvationSnapshot } from './ovation';
import { validateKp, type KpReading } from './kp';
import { loadOvationCache, saveOvationCache } from './cache';

/**
 * Data layer for the UI and the renderer. Runs on timers, completely separate from the
 * animation loop: the scene only receives validated snapshots.
 */

export type ConnectionStatus =
  | 'connecting' // first request in flight, nothing to show yet
  | 'live' // last request succeeded
  | 'retrying' // last request failed, showing older data
  | 'offline'; // requests failing and no data at all

export type OvationSource = 'network' | 'cache';

export interface SpaceWeatherState {
  status: ConnectionStatus;
  ovation: OvationSnapshot | null;
  ovationSource: OvationSource | null;
  /** Local time of the last successful OVATION fetch (or of the cached one). */
  lastSuccess: Date | null;
  kp: KpReading | null;
  /** Local time of the last successful Kp fetch. */
  kpFetchedAt: Date | null;
  consecutiveFailures: number;
}

const BACKOFF_MS = [30_000, 60_000, 120_000, 240_000];

function initialState(): SpaceWeatherState {
  const cached = loadOvationCache();
  return {
    status: 'connecting',
    ovation: cached?.snapshot ?? null,
    ovationSource: cached ? 'cache' : null,
    lastSuccess: cached?.fetchedAt ?? null,
    kp: null,
    kpFetchedAt: null,
    consecutiveFailures: 0,
  };
}

export function useSpaceWeather(): SpaceWeatherState {
  const [state, setState] = useState<SpaceWeatherState>(initialState);

  useEffect(() => {
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let inFlight: AbortController | null = null;
    let nextDueAt = 0;
    let failures = 0;
    let lastInteraction = Date.now();
    let lastAttemptAt = 0;
    const isIdle = () => Date.now() - lastInteraction > IDLE_AFTER_MS;

    const schedule = (delay: number) => {
      if (disposed) return;
      clearTimeout(timer);
      nextDueAt = Date.now() + delay;
      timer = setTimeout(() => void refresh(), delay);
    };

    const refresh = async () => {
      if (disposed || inFlight) return;
      // Avoid polling while the tab is hidden; refresh on return instead.
      if (document.visibilityState === 'hidden') {
        nextDueAt = Date.now();
        return;
      }
      const controller = new AbortController();
      inFlight = controller;
      lastAttemptAt = Date.now();

      const [ovationResult, kpResult] = await Promise.allSettled([
        fetchJson(OVATION_URL, controller.signal).then((raw) => validateOvation(raw)),
        fetchJson(KP_URL, controller.signal).then((raw) => validateKp(raw)),
      ]);
      inFlight = null;
      if (disposed || controller.signal.aborted) return;

      const now = new Date();
      if (ovationResult.status === 'fulfilled') {
        failures = 0;
        saveOvationCache(ovationResult.value, now);
      } else {
        failures += 1;
        if (import.meta.env.DEV) console.warn('[aurora-earth] OVATION update failed', ovationResult.reason);
      }
      if (kpResult.status === 'rejected' && import.meta.env.DEV) {
        console.warn('[aurora-earth] Kp update failed', kpResult.reason);
      }

      setState((prev) => {
        const ovation = ovationResult.status === 'fulfilled' ? ovationResult.value : prev.ovation;
        const ok = ovationResult.status === 'fulfilled';
        return {
          status: ok ? 'live' : ovation ? 'retrying' : 'offline',
          ovation,
          ovationSource: ok ? 'network' : prev.ovationSource,
          lastSuccess: ok ? now : prev.lastSuccess,
          // Kp is independent: keep the last good reading, never invent one.
          kp: kpResult.status === 'fulfilled' ? kpResult.value : prev.kp,
          kpFetchedAt: kpResult.status === 'fulfilled' ? now : prev.kpFetchedAt,
          consecutiveFailures: failures,
        };
      });

      // Poll less often when nobody has touched the page for a while (saves mobile data).
      const base = isIdle() ? IDLE_REFRESH_INTERVAL_MS : REFRESH_INTERVAL_MS;
      const delay =
        failures === 0 ? base : (BACKOFF_MS[Math.min(failures - 1, BACKOFF_MS.length - 1)] ?? base);
      schedule(delay);
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && Date.now() >= nextDueAt) void refresh();
    };
    const onOnline = () => void refresh();
    const onInteraction = () => {
      const wasIdle = isIdle();
      lastInteraction = Date.now();
      // Coming back from idle: catch up if the normal interval has already passed.
      if (wasIdle && Date.now() - lastAttemptAt >= REFRESH_INTERVAL_MS) void refresh();
    };
    const interactionEvents = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);
    for (const ev of interactionEvents) window.addEventListener(ev, onInteraction, { passive: true });
    void refresh();

    return () => {
      disposed = true;
      clearTimeout(timer);
      inFlight?.abort();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
      for (const ev of interactionEvents) window.removeEventListener(ev, onInteraction);
    };
  }, []);

  return state;
}

/** Forecast considered stale when its valid time is this far in the past. */
export const STALE_AFTER_MS = 45 * 60_000;

export function isForecastStale(snapshot: OvationSnapshot | null, now: Date): boolean {
  return !!snapshot && now.getTime() - snapshot.forecastTime.getTime() > STALE_AFTER_MS;
}
