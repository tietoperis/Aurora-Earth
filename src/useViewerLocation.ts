import { useCallback, useState } from 'react';
import { snapToGrid, type GridLocation } from './geo/location';

export type LocateError = 'denied' | 'unavailable' | 'unsupported';

/**
 * Viewer location for the local aurora readout. Held in memory only (never stored or sent);
 * the browser's own position is requested only when the user presses the button, and is
 * snapped to the 1-degree grid immediately.
 */
export function useViewerLocation() {
  const [location, setLocation] = useState<GridLocation | null>(null);
  // The last device fix, kept (in memory only) so a stray tap on the globe can be undone.
  const [deviceLocation, setDeviceLocation] = useState<GridLocation | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<LocateError | null>(null);

  const locate = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setError('unsupported');
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const snapped = snapToGrid(pos.coords.latitude, pos.coords.longitude, 'device');
        if (snapped) {
          setLocation(snapped);
          setDeviceLocation(snapped);
        } else setError('unavailable');
      },
      (err) => {
        setLocating(false);
        setError(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable');
      },
      // Coarse is enough (1-degree grid); accept a recent cached fix.
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 10 * 60_000 },
    );
  }, []);

  const pick = useCallback((lat: number, lon: number) => {
    const snapped = snapToGrid(lat, lon, 'globe');
    if (snapped) {
      setLocation(snapped);
      setError(null);
    }
  }, []);

  const clear = useCallback(() => {
    setLocation(null);
    setDeviceLocation(null);
    setError(null);
  }, []);

  const restoreDevice = useCallback(() => {
    if (deviceLocation) setLocation(deviceLocation);
  }, [deviceLocation]);

  const canRestoreDevice = deviceLocation !== null && location?.source !== 'device';

  return { location, locating, error, locate, pick, clear, restoreDevice, canRestoreDevice };
}
