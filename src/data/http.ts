import { MAX_RESPONSE_BYTES, REQUEST_TIMEOUT_MS } from './endpoints';

/** Error categories safe to show to users. Raw error text is never displayed. */
export type FetchFailure = 'network' | 'timeout' | 'http' | 'too-large' | 'invalid-json' | 'invalid-data';

export class DataFetchError extends Error {
  readonly kind: FetchFailure;
  constructor(kind: FetchFailure, detail?: string) {
    super(detail ? `${kind}: ${detail}` : kind);
    this.name = 'DataFetchError';
    this.kind = kind;
  }
}

/**
 * GET a fixed JSON endpoint with a timeout, size limit and no credentials.
 * Returns the parsed JSON as `unknown`; callers must validate it.
 */
export async function fetchJson(url: string, outerSignal?: AbortSignal): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException('timeout', 'TimeoutError')), REQUEST_TIMEOUT_MS);
  const onOuterAbort = () => controller.abort(outerSignal?.reason);
  outerSignal?.addEventListener('abort', onOuterAbort, { once: true });

  try {
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'GET',
        mode: 'cors',
        credentials: 'omit',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
    } catch (err) {
      if (controller.signal.aborted && !outerSignal?.aborted) throw new DataFetchError('timeout');
      throw err instanceof DOMException && err.name === 'AbortError' ? err : new DataFetchError('network');
    }

    if (!response.ok) throw new DataFetchError('http', String(response.status));

    const declared = Number(response.headers.get('content-length'));
    if (Number.isFinite(declared) && declared > MAX_RESPONSE_BYTES) throw new DataFetchError('too-large');

    const text = await response.text();
    if (text.length > MAX_RESPONSE_BYTES) throw new DataFetchError('too-large');

    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new DataFetchError('invalid-json');
    }
  } finally {
    clearTimeout(timer);
    outerSignal?.removeEventListener('abort', onOuterAbort);
  }
}
