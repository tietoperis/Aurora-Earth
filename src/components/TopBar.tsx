import type { ConnectionStatus } from '../data/useSpaceWeather';
import { formatRelative } from '../format';
import { useNow } from '../useNow';

interface Props {
  status: ConnectionStatus;
  lastSuccess: Date | null;
  fromCache: boolean;
  forecastStale: boolean;
}

/** One quiet status line. No brand mark: the globe is the identity. */
export function TopBar({ status, lastSuccess, fromCache, forecastStale }: Props) {
  const now = useNow(15_000);
  const tone = status === 'live' && !forecastStale ? 'ok' : status === 'connecting' ? 'pending' : status === 'offline' ? 'bad' : 'warn';

  let label: string;
  if (status === 'connecting') label = 'Connecting to NOAA';
  else if (status === 'live') label = forecastStale ? 'Forecast is stale' : 'Live NOAA forecast';
  else if (status === 'retrying') label = 'NOAA unreachable, retrying';
  else label = 'NOAA unavailable';

  const age = lastSuccess
    ? `${fromCache ? 'saved copy, ' : 'updated '}${formatRelative(lastSuccess, now)}`
    : status === 'connecting'
      ? null
      : 'no forecast yet';

  return (
    <header className="status">
      <h1 className="visually-hidden">Aurora Earth</h1>
      <p className={`status__line status__line--${tone}`}>
        <span className="status__dot" aria-hidden="true" />
        {/* Only the state is live; the ticking age is not re-announced. */}
        <span role="status" aria-live="polite">
          {label}
        </span>
        {age && <span className="status__age">{age}</span>}
      </p>
    </header>
  );
}
