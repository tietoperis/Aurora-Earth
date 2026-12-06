import { useId, useMemo, useState, type ReactNode } from 'react';
import { subsolarPoint } from '../astro/sun';
import type { OvationSnapshot } from '../data/ovation';
import type { KpReading } from '../data/kp';
import { formatLat, formatLon, formatRelative, formatUtc } from '../format';
import { useNow } from '../useNow';

interface Props {
  ovation: OvationSnapshot | null;
  kp: KpReading | null;
  forecastStale: boolean;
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

function kpLabel(kp: number): string {
  if (kp >= 5) return `G${Math.min(5, Math.floor(kp) - 4)} storm`;
  if (kp >= 4) return 'active';
  if (kp >= 3) return 'unsettled';
  return 'quiet';
}

export function InfoPanel({ ovation, kp, forecastStale }: Props) {
  const now = useNow(1000);
  const sun = useMemo(() => subsolarPoint(now), [now]);
  const [expanded, setExpanded] = useState(false); // only affects narrow screens (CSS)
  const bodyId = useId();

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
          Peak <span className="mono">{ovation ? `N ${ovation.peakNorth}% · S ${ovation.peakSouth}%` : '—'}</span>
        </span>
        <span className="info-panel__chevron" aria-hidden="true">{expanded ? '▾' : '▴'}</span>
      </button>
      <div className="info-panel__body" id={bodyId}>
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
        Curtain shapes and motion are illustrative, not observed. Height is exaggerated ×2.5. Clouds are a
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
        only in this browser&rsquo;s local storage.
      </p>
      </div>
    </aside>
  );
}
