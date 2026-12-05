import type { ConnectionStatus } from '../data/useSpaceWeather';
import { formatLocalTime, formatRelative } from '../format';
import { useNow } from '../useNow';

interface Props {
  status: ConnectionStatus;
  lastSuccess: Date | null;
  fromCache: boolean;
  forecastStale: boolean;
}

const STATUS_LABEL: Record<ConnectionStatus, string> = {
  connecting: 'Connecting to NOAA',
  live: 'NOAA connected',
  retrying: 'NOAA unreachable · retrying',
  offline: 'NOAA unavailable',
};

export function TopBar({ status, lastSuccess, fromCache, forecastStale }: Props) {
  const now = useNow(1000);
  const tone = status === 'live' && !forecastStale ? 'ok' : status === 'connecting' ? 'pending' : status === 'offline' ? 'bad' : 'warn';

  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand__mark" aria-hidden="true" />
        <h1 className="brand__title">AURORA EARTH</h1>
      </div>
      <div className="topbar__status">
        <span className={`status-pill status-pill--${tone}`} role="status" aria-live="polite">
          <span className="status-pill__dot" aria-hidden="true" />
          {STATUS_LABEL[status]}
          {status === 'live' && forecastStale ? ' · forecast stale' : ''}
        </span>
        <span className="topbar__updated">
          {lastSuccess ? (
            <>
              Last successful update{' '}
              <time dateTime={lastSuccess.toISOString()}>{formatLocalTime(lastSuccess)}</time>{' '}
              <span className="muted">({formatRelative(lastSuccess, now)}{fromCache ? ', saved copy' : ''})</span>
            </>
          ) : (
            <span className="muted">No successful update yet</span>
          )}
        </span>
      </div>
    </header>
  );
}
