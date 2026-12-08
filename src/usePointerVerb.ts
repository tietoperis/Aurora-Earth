import { useSyncExternalStore } from 'react';

const QUERY = '(pointer: coarse)';

function subscribe(cb: () => void) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener('change', cb);
  return () => mql.removeEventListener('change', cb);
}

/** "Tap" on touch-first devices, "Click" otherwise, for instructions that name the gesture. */
export function usePointerVerb(): 'Tap' | 'Click' {
  const coarse = useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);
  return coarse ? 'Tap' : 'Click';
}
