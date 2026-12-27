import { useCallback, useEffect, useState } from 'react';
import { estimateFare } from '../services/api';

/**
 * Debounced server-side pricing estimator hook.
 * Avoids spamming Render APIs during rapid slider/pill interaction
 * and cancels in-flight requests cleanly on parameter changes.
 */
export function useDebouncedEstimate(payload, { enabled = true, delayMs = 260 } = {}) {
  const payloadKey = JSON.stringify(payload || {});
  const [estimate, setEstimate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [retryTick, setRetryTick] = useState(0);

  const reload = useCallback(() => {
    setRetryTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    const controller = new AbortController();
    setLoading(true);
    setError('');

    const timerId = window.setTimeout(async () => {
      try {
        const res = await estimateFare(JSON.parse(payloadKey), { signal: controller.signal });
        if (cancelled) return;
        const result = res?.data?.data || res?.data || null;
        setEstimate(result);
        setError('');
      } catch (err) {
        if (cancelled || err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
          return;
        }
        setEstimate(null);
        setError(
          (err?.code === 'HTML_RESPONSE_ERROR' ? err.message : '') ||
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          (err?.code === 'ECONNABORTED' ? 'Server is waking up — please tap Retry.' : '') ||
          'Unable to calculate live estimate right now.'
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, delayMs);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      controller.abort();
    };
  }, [payloadKey, enabled, delayMs, retryTick]);

  return { estimate, loading, error, reload };
}
