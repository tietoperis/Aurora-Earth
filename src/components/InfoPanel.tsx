import { useId, useMemo, useState, type ReactNode } from 'react';
import { skyState, solarElevation, subsolarPoint, type SkyState } from '../astro/sun';
import { ovationValueAt, type GridLocation } from '../geo/location';
import type { LocateError } from '../useViewerLocation';
import type { OvationSnapshot } from '../data/ovation';
import type { KpReading } from '../data/kp';
import { formatLat, formatLon, formatRelative, formatUtc } from '../format';
import { useNow } from '../useNow';

interface Props {
  ovation: OvationSnapshot | null;
  kp: KpReading | null;
  forecastStale: boolean;
  viewer: {
    location: GridLocation | null;
    locating: boolean;
    error: LocateError | null;
    locate: () => void;
    clear: () => void;
  };
}

function Row({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div className="info-row">
      <dt title={hint}>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

const Unavailable = () => <span className="muted">Unavailable</span>;

const LOCATE_ERROR_TEXT: Record<LocateError, string> = {
  denied: 'Location permission was not given. You can click the globe to choose a place instead.',
  unavailable: 'Your location could not be determined. You can click the globe to choose a place instead.',
  unsupported: 'This browser cannot share its location. You can click the globe to choose a place instead.',
};

const SKY_TEXT: Record<SkyState, string> = {
  dark: 'Dark',
  twilight: 'Twilight',
  daylight: 'Daylight',
};

const gridDeg = (v: number, pos: string, neg: string) => `${Math.abs(v)}° ${v >= 0 ? pos : neg}`;

function LocationSection({ viewer, ovation, forecastStale, now }: {
  viewer: Props['viewer'];
  ovation: OvationSnapshot | null;
  forecastStale: boolean;
  now: Date;
}) {
  const { location, locating, error, locate, clear } = viewer;
  if (!location) {
    return (
      <section aria-label="Aurora at your location">
        <h2 className="panel__heading">Your location</h2>
        <p className="loc__hint">See NOAA&rsquo;s current aurora forecast for a place.</p>
        <div className="loc__actions">
          <button type="button" className="loc-button" onClick={locate} disabled={locating}>
            {locating ? 'Locating…' : 'Use my location'}
          </button>
          <span className="muted">or click the globe</span>
        </div>
        {error && (
          <p className="loc__error" role="status">
            {LOCATE_ERROR_TEXT[error]}
          </p>
        )}
      </section>
    );
  }

  const value = ovation ? ovationValueAt(ovation.grid, location) : null;
  const elevation = solarElevation(now, location.lat, location.lon);
  const sky = skyState(elevation);
  return (
    <section aria-label="Aurora at your location">
      <h2 className="panel__heading">Your location</h2>
      <dl>
        <Row label="Place" hint="Rounded to the 1° forecast grid">
          <span className="mono">
            {gridDeg(location.lat, 'N', 'S')}, {gridDeg(location.lon, 'E', 'W')}
          </span>{' '}
          <span className="muted">({location.source === 'device' ? 'your device' : 'picked'})</span>
        </Row>
        <Row label="Chance of visible aurora" hint="NOAA OVATION forecast probability for this 1° grid cell">
          {value !== null && ovation ? (
            <span className={forecastStale ? 'warn-text' : undefined}>
              <span className="mono loc__value">{value}%</span>{' '}
              <span className="muted">at {formatUtc(ovation.forecastTime).slice(11)}</span>
            </span>
          ) : (
            <Unavailable />
          )}
        </Row>
        <Row label="Sky now" hint="From the Sun's position at this place (computed locally)">
          <span>
            {SKY_TEXT[sky]} <span className="muted mono">· Sun {elevation >= 0 ? '+' : '−'}{Math.abs(elevation).toFixed(0)}°</span>
          </span>
        </Row>
      </dl>
      <p className="loc__hint">
        {sky === 'daylight'
          ? 'Aurora cannot be seen in daylight. '
          : sky === 'twilight'
            ? 'Only bright aurora shows in twilight. '
            : ''}
        The forecast covers roughly the next hour; seeing aurora also needs a clear sky.
      </p>
      <div className="loc__actions">
        <button type="button" className="loc-button loc-button--quiet" onClick={clear}>
          Clear location
        </button>
        <span className="muted">or click the globe to move it</span>
      </div>
    </section>
  );
}

function kpLabel(kp: number): string {
  if (kp >= 5) return `G${Math.min(5, Math.floor(kp) - 4)} storm`;
  if (kp >= 4) return 'active';
  if (kp >= 3) return 'unsettled';
  return 'quiet';
}

export function InfoPanel({ ovation, kp, forecastStale, viewer }: Props) {
  const now = useNow(1000);
  const sun = useMemo(() => subsolarPoint(now), [now]);
  const [expanded, setExpanded] = useState(false); // only affects narrow screens (CSS)
  const bodyId = useId();
  const summaryLocal = viewer.location && ovation ? ovationValueAt(ovation.grid, viewer.location) : null;

  return (
    <aside className="panel info-panel" aria-label="Space weather details" data-expanded={expanded}>
      <button
        type="button"
        className="info-panel__summary"
        aria-expanded={expanded}
        aria-controls={bodyId}
        onClick={() => setExpanded((v) => !v)}
      >
        <span>
          Kp <span className="mono">{kp ? kp.kp.toFixed(2) : '—'}</span>
          <span className="muted"> · </span>
          {summaryLocal !== null ? (
            <>
              Your location <span className="mono">{summaryLocal}%</span>
            </>
          ) : (
            <>
              Peak <span className="mono">{ovation ? `N ${ovation.peakNorth}% · S ${ovation.peakSouth}%` : '—'}</span>
            </>
          )}
        </span>
        <span className="info-panel__chevron" aria-hidden="true">{expanded ? '▾' : '▴'}</span>
      </button>
      <div className="info-panel__body" id={bodyId}>
      <LocationSection viewer={viewer} ovation={ovation} forecastStale={forecastStale} now={now} />

      <section>
        <h2 className="panel__heading">Rendering time</h2>
        <dl>
          <Row label="Current UTC">
            <time className="mono" dateTime={now.toISOString()}>{formatUtc(now, true)}</time>
          </Row>
          <Row label="Subsolar point" hint="Where the Sun is directly overhead now (computed locally)">
            <span className="mono">{formatLat(sun.lat)}, {formatLon(sun.lon)}</span>
          </Row>
        </dl>
      </section>

      <section>
        <h2 className="panel__heading">NOAA SWPC data</h2>
        <dl>
          <Row label="Kp index" hint="Planetary K-index, 3-hour interval (NOAA SWPC)">
            {kp ? (
              <span>
                <span className="mono kp-value">{kp.kp.toFixed(2)}</span>{' '}
                <span className="muted">{kpLabel(kp.kp)} · {formatUtc(kp.intervalStart).slice(11)}</span>
              </span>
            ) : (
              <Unavailable />
            )}
          </Row>
          <Row label="Aurora forecast for" hint="OVATION model forecast valid time">
            {ovation ? (
              <span className={forecastStale ? 'warn-text' : undefined}>
                <time className="mono" dateTime={ovation.forecastTime.toISOString()}>{formatUtc(ovation.forecastTime)}</time>{' '}
                <span className="muted">({formatRelative(ovation.forecastTime, now)})</span>
              </span>
            ) : (
              <Unavailable />
            )}
          </Row>
          <Row label="Based on observation" hint="Solar wind observation time the forecast is based on">
            {ovation ? <time className="mono" dateTime={ovation.observationTime.toISOString()}>{formatUtc(ovation.observationTime)}</time> : <Unavailable />}
          </Row>
          <Row label="Peak aurora probability" hint="Highest forecast probability of visible aurora in each hemisphere">
            {ovation ? (
              <span className="mono">
                N {ovation.peakNorth}% <span className="muted">·</span> S {ovation.peakSouth}%
              </span>
            ) : (
              <Unavailable />
            )}
          </Row>
        </dl>
      </section>

      <p className="panel__note">
        Aurora location and brightness follow the NOAA OVATION forecast (probability of visible aurora).
        Curtain shapes and motion are illustrative, not observed. Height is to scale (about 100–300 km). Clouds are a
        static satellite-derived layer, not current weather.
      </p>
      <p className="panel__note panel__credits">
        <strong>Data:</strong> NOAA Space Weather Prediction Center (OVATION, Kp).{' '}
        <strong>Imagery:</strong> NASA Earth Observatory (Blue Marble, Black Marble), NASA SVS / NOAA CPC
        (clouds).{' '}
        <strong>Privacy:</strong> no cookies and no advertising trackers. Anonymous page-view statistics
        are collected with Vercel Web Analytics (cookie-free; no personal profile is built). The site is
        hosted by Vercel, which processes your IP address to serve it. Your browser loads data directly
        from NOAA (services.swpc.noaa.gov), which also sees your IP address. The latest forecast is kept
        only in this browser&rsquo;s local storage. If you choose &ldquo;Use my location&rdquo;, your
        position is rounded to 1° and used only on this page: it is not stored or sent anywhere.
      </p>
      </div>
    </aside>
  );
}
