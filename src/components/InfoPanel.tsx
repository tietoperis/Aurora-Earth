import { useId, useMemo, useState, type ReactNode } from 'react';
import { skyState, solarElevation, subsolarPoint, type SkyState } from '../astro/sun';
import { ovationValueAt, type GridLocation } from '../geo/location';
import type { LocateError } from '../useViewerLocation';
import type { OvationSnapshot } from '../data/ovation';
import type { KpReading } from '../data/kp';
import { formatLat, formatLocalTime, formatLon, formatRelative, formatUtc } from '../format';
import { useNow } from '../useNow';
import { usePointerVerb } from '../usePointerVerb';
import { Icon } from './Icon';

interface Props {
  ovation: OvationSnapshot | null;
  kp: KpReading | null;
  forecastStale: boolean;
  lastSuccess: Date | null;
  fromCache: boolean;
  viewer: {
    location: GridLocation | null;
    locating: boolean;
    error: LocateError | null;
    locate: () => void;
    clear: () => void;
    restoreDevice: () => void;
    canRestoreDevice: boolean;
  };
}

/** One fact per row: label left, value right on a shared tabular column. */
function Row({ label, children, note }: { label: string; children: ReactNode; note?: string }) {
  return (
    <div className="row">
      <dt>
        {label}
        {note && <span className="row__note">{note}</span>}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}

/** Drawn separator dot (the face's U+00B7 sits off-centre); a space keeps the text readable when copied. */
const Sep = () => (
  <>
    {' '}
    <span className="sep" aria-hidden="true" />{' '}
  </>
);

const Unavailable = () => <span className="dim">Unavailable</span>;

const LOCATE_ERROR_TEXT: Record<LocateError, string> = {
  denied: 'Location permission was not given.',
  unavailable: 'Your location could not be determined.',
  unsupported: 'This browser cannot share its location.',
};

const SKY_TEXT: Record<SkyState, string> = {
  dark: 'Dark sky',
  twilight: 'Twilight',
  daylight: 'Daylight',
};

type Level = 'unlikely' | 'low' | 'possible' | 'likely';

/** Plain-word reading of an OVATION probability. Thresholds are a reading aid, not NOAA categories. */
function chanceLevel(p: number): Level {
  if (p >= 50) return 'likely';
  if (p >= 20) return 'possible';
  if (p >= 5) return 'low';
  return 'unlikely';
}

const LEVEL_TEXT: Record<Level, string> = {
  unlikely: 'Unlikely',
  low: 'Low chance',
  possible: 'Possible',
  likely: 'Likely',
};

function kpLabel(kp: number): string {
  if (kp >= 5) return `G${Math.min(5, Math.floor(kp) - 4)} storm`;
  if (kp >= 4) return 'Active';
  if (kp >= 3) return 'Unsettled';
  return 'Quiet';
}

const gridDeg = (v: number, pos: string, neg: string) => `${Math.abs(v)}° ${v >= 0 ? pos : neg}`;
const hhmm = (d: Date) => formatUtc(d).slice(11);

export function InfoPanel({ ovation, kp, forecastStale, lastSuccess, fromCache, viewer }: Props) {
  const now = useNow(1000);
  const sun = useMemo(() => subsolarPoint(now), [now]);
  const verb = usePointerVerb();
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const { location } = viewer;

  const local = location && ovation ? ovationValueAt(ovation.grid, location) : null;
  const elevation = location ? solarElevation(now, location.lat, location.lon) : null;
  const sky = elevation !== null ? skyState(elevation) : null;
  const level = local !== null ? chanceLevel(local) : null;

  // ---- The sign: what the plate says when closed ----
  let headline: ReactNode;
  let subline: ReactNode;
  let figure: ReactNode = null;
  if (location) {
    headline = level ? `${LEVEL_TEXT[level]} here` : 'Chance here unavailable';
    subline =
      sky && elevation !== null ? (
        <>
          {SKY_TEXT[sky]}
          <Sep />
          Sun {elevation >= 0 ? '+' : '−'}
          {Math.abs(elevation).toFixed(0)}°
        </>
      ) : null;
    figure = local !== null ? `${local}%` : '—';
  } else {
    headline = 'Can you see aurora?';
    subline = ovation ? (
      <>
        Highest chance now {ovation.peakNorth}% north, {ovation.peakSouth}% south
      </>
    ) : (
      'Forecast unavailable'
    );
  }

  const levelClass = level === 'possible' || level === 'likely' ? ' sign__figure--signal' : '';

  return (
    <aside className="plate" aria-label="Aurora forecast" data-open={open}>
      <button
        type="button"
        className="sign"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="sign__grabber" aria-hidden="true" />
        <span className="sign__text">
          <span className="sign__headline">{headline}</span>
          {subline && <span className="sign__subline">{subline}</span>}
        </span>
        {figure !== null && (
          <span className={`sign__figure${levelClass}${forecastStale ? ' sign__figure--stale' : ''}`}>{figure}</span>
        )}
        <span className="sign__chevron" aria-hidden="true">
          <Icon name="chevron" />
        </span>
        <span className="visually-hidden">{open ? 'Hide details' : 'Show details'}</span>
      </button>

      {!location && (
        <div className="plate__actions">
          <button type="button" className="btn btn--primary" onClick={viewer.locate} disabled={viewer.locating}>
            <Icon name="locate" />
            {viewer.locating ? 'Locating…' : 'Use my location'}
          </button>
          <span className="dim">or {verb.toLowerCase()} the globe</span>
        </div>
      )}
      {!location && viewer.error && (
        <p className="plate__message" role="status">
          {LOCATE_ERROR_TEXT[viewer.error]} You can {verb.toLowerCase()} the globe to choose a place instead.
        </p>
      )}

      <div className="plate__drawer" id={bodyId}>
        <div className="plate__drawer-inner" inert={!open}>
          <div className="plate__body">
            {location && (
              <section aria-labelledby={`${bodyId}-here`}>
                <h2 className="plate__heading" id={`${bodyId}-here`}>
                  Your place
                </h2>
                <dl>
                  <Row label="Place" note={location.source === 'device' ? 'From your device, rounded to 1°' : 'Picked on the globe'}>
                    <span className="num">
                      {gridDeg(location.lat, 'N', 'S')}, {gridDeg(location.lon, 'E', 'W')}
                    </span>
                  </Row>
                  <Row label="Chance of visible aurora" note="NOAA forecast probability for this 1° cell">
                    {local !== null && ovation ? (
                      <span className={forecastStale ? 'warn' : undefined}>
                        <span className="num">{local}%</span> <span className="dim">at {hhmm(ovation.forecastTime)}</span>
                      </span>
                    ) : (
                      <Unavailable />
                    )}
                  </Row>
                  {sky && elevation !== null && (
                    <Row label="Sky now" note="From the Sun’s position here">
                      {SKY_TEXT[sky]}{' '}
                      <span className="dim num">
                        Sun {elevation >= 0 ? '+' : '−'}
                        {Math.abs(elevation).toFixed(0)}°
                      </span>
                    </Row>
                  )}
                </dl>
                <p className="plate__message">
                  {sky === 'daylight'
                    ? 'Aurora cannot be seen in daylight. '
                    : sky === 'twilight'
                      ? 'Only bright aurora shows in twilight. '
                      : ''}
                  The forecast covers roughly the next hour; seeing aurora also needs a clear sky.
                </p>
                <div className="plate__actions plate__actions--inline">
                  {viewer.canRestoreDevice && (
                    <button type="button" className="btn" onClick={viewer.restoreDevice}>
                      <Icon name="locate" />
                      Back to my location
                    </button>
                  )}
                  <button type="button" className="btn btn--quiet" onClick={viewer.clear}>
                    Clear place
                  </button>
                  <span className="dim">{verb} the globe to move it</span>
                </div>
              </section>
            )}

            <section aria-labelledby={`${bodyId}-sw`}>
              <h2 className="plate__heading" id={`${bodyId}-sw`}>
                Space weather
              </h2>
              <dl>
                <Row label="Kp index" note="Global geomagnetic activity, 0–9, last 3-hour interval">
                  {kp ? (
                    <span>
                      <span className="num">{kp.kp.toFixed(2)}</span>{' '}
                      <span className="dim">
                        {kpLabel(kp.kp)}
                        <Sep />
                        {hhmm(kp.intervalStart)}
                      </span>
                    </span>
                  ) : (
                    <Unavailable />
                  )}
                </Row>
                <Row label="Highest chance" note="Peak forecast probability in each hemisphere">
                  {ovation ? (
                    <span className="num">
                      N {ovation.peakNorth}%
                      <Sep />S {ovation.peakSouth}%
                    </span>
                  ) : (
                    <Unavailable />
                  )}
                </Row>
              </dl>
            </section>

            <details className="disclosure">
              <summary>
                Data &amp; privacy
                <Icon name="chevron" />
              </summary>
              <dl>
                <Row label="Forecast for" note="OVATION model valid time">
                  {ovation ? (
                    <span className={forecastStale ? 'warn' : undefined}>
                      <time className="num" dateTime={ovation.forecastTime.toISOString()}>
                        {formatUtc(ovation.forecastTime)}
                      </time>{' '}
                      <span className="dim">({formatRelative(ovation.forecastTime, now)})</span>
                    </span>
                  ) : (
                    <Unavailable />
                  )}
                </Row>
                <Row label="Based on observation" note="Solar wind measurement time">
                  {ovation ? (
                    <time className="num" dateTime={ovation.observationTime.toISOString()}>
                      {formatUtc(ovation.observationTime)}
                    </time>
                  ) : (
                    <Unavailable />
                  )}
                </Row>
                <Row label="Last update" note={fromCache ? 'Saved copy in this browser' : 'Your local time'}>
                  {lastSuccess ? (
                    <span>
                      <time className="num" dateTime={lastSuccess.toISOString()}>
                        {formatLocalTime(lastSuccess)}
                      </time>{' '}
                      <span className="dim">({formatRelative(lastSuccess, now)})</span>
                    </span>
                  ) : (
                    <span className="dim">None yet</span>
                  )}
                </Row>
                <Row label="Current UTC">
                  <time className="num" dateTime={now.toISOString()}>
                    {formatUtc(now)}
                  </time>
                </Row>
                <Row label="Sun overhead at" note="Subsolar point, computed locally">
                  <span className="num">
                    {formatLat(sun.lat)}, {formatLon(sun.lon)}
                  </span>
                </Row>
              </dl>
              <div className="ruled">
                <p>
                  <strong>What you see.</strong> Where the aurora glows, and how strongly, shows NOAA’s forecast
                  probability of visible aurora, not its actual brightness. Curtain shapes and motion are
                  illustrative, not observed. Height is to scale (about 100–300 km). Clouds are a static
                  satellite-derived layer, not current weather.
                </p>
                <p>
                  <strong>Data.</strong> NOAA Space Weather Prediction Center (OVATION, Kp).{' '}
                  <strong>Imagery.</strong> NASA Earth Observatory (Blue Marble, Black Marble), NASA SVS / NOAA CPC
                  (clouds).
                </p>
                <p>
                  <strong>Privacy.</strong> No cookies and no advertising trackers. Anonymous page-view statistics
                  are collected with Vercel Web Analytics (cookie-free; no personal profile is built). The site is
                  hosted by Vercel, which processes your IP address to serve it. Your browser loads data directly
                  from NOAA (services.swpc.noaa.gov), which also sees your IP address. The latest forecast is kept
                  only in this browser’s local storage. If you choose “Use my location”, your position is rounded
                  to 1° and used only on this page: it is not stored or sent anywhere.
                </p>
              </div>
            </details>
          </div>
        </div>
      </div>
    </aside>
  );
}
