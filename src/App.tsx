import { useCallback, useEffect, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { EarthView } from './components/EarthView';
import { TopBar } from './components/TopBar';
import { InfoPanel } from './components/InfoPanel';
import { ControlBar } from './components/ControlBar';
import { isForecastStale, useSpaceWeather } from './data/useSpaceWeather';
import { useNow } from './useNow';
import { useViewerLocation } from './useViewerLocation';

export function App() {
  const weather = useSpaceWeather();
  const viewer = useViewerLocation();
  const [autoRotate, setAutoRotate] = useState(true);
  const [auroraVisible, setAuroraVisible] = useState(true);
  const [cloudsVisible, setCloudsVisible] = useState(true);
  const [resetToken, setResetToken] = useState(0);
  const onReset = useCallback(() => setResetToken((n) => n + 1), []);
  const now = useNow(30_000);
  const stale = isForecastStale(weather.ovation, now);

  // When a place is set, stop orbiting so its marker stays in view.
  const placeKey = viewer.location ? `${viewer.location.lat},${viewer.location.lon}` : null;
  useEffect(() => {
    if (placeKey) setAutoRotate(false);
  }, [placeKey]);

  return (
    <div className="app">
      <EarthView
        grid={weather.ovation?.grid ?? null}
        autoRotate={autoRotate}
        auroraVisible={auroraVisible}
        cloudsVisible={cloudsVisible}
        resetToken={resetToken}
        marker={viewer.location}
        onPick={viewer.pick}
      />
      <div className="vignette" aria-hidden="true" />
      <TopBar
        status={weather.status}
        lastSuccess={weather.lastSuccess}
        fromCache={weather.ovationSource === 'cache'}
        forecastStale={stale}
      />
      <div className="dock">
        <InfoPanel
        ovation={weather.ovation}
        kp={weather.kp}
        forecastStale={stale}
        lastSuccess={weather.lastSuccess}
        fromCache={weather.ovationSource === 'cache'}
        viewer={viewer}
      />
        <ControlBar
          autoRotate={autoRotate}
          auroraVisible={auroraVisible}
          cloudsVisible={cloudsVisible}
          onAutoRotate={setAutoRotate}
          onAurora={setAuroraVisible}
          onClouds={setCloudsVisible}
          onReset={onReset}
        />
      </div>
      <Analytics />
    </div>
  );
}
