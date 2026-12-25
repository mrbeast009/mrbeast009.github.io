import { useCallback, useEffect, useRef, useState } from 'react';
import { getQuotes, getSeries } from '../lib/data';
import type { Candle, Quote } from '../lib/types';

interface Result {
  quotes: Record<string, Quote>;
  errors: Record<string, string>;
  lastSync: number | null;
  loading: boolean;
  refresh: () => void;
}

/** Poll a set of symbols as one batch tick. */
export function useQuotes(symbols: string[], refreshMs: number): Result {
  const [quotes, setQuotes] = useState<Record<string, Quote>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [lastSync, setLastSync] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const key = symbols.join(',');

  useEffect(() => {
    const id = window.setInterval(() => setTick((value) => value + 1), refreshMs);
    return () => window.clearInterval(id);
  }, [refreshMs]);

  useEffect(() => {
    let cancelled = false;
    const list = key ? key.split(',') : [];
    if (!list.length) {
      setLoading(false);
      return;
    }
    setLoading(true);
    getQuotes(list)
      .then((result) => {
        if (cancelled) return;
        setQuotes((previous) => ({ ...previous, ...result.quotes }));
        setErrors(result.errors);
        if (Object.keys(result.quotes).length) setLastSync(Date.now());
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setErrors({ '*': error instanceof Error ? error.message : 'Quote request failed' });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [key, tick]);

  const refresh = useCallback(() => setTick((value) => value + 1), []);
  const stable = useRef(refresh);
  stable.current = refresh;

  return { quotes, errors, lastSync, loading, refresh };
}

export function useSeries(symbol: string, interval: '5min' | '15min' | '1h' | '1day' | '1week', outputsize: number, refreshMs: number) {
  const [state, setState] = useState<{ candles: Candle[]; loading: boolean; error: string | null }>({
    candles: [],
    loading: true,
    error: null,
  });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTick((value) => value + 1), refreshMs);
    return () => window.clearInterval(id);
  }, [refreshMs]);

  useEffect(() => {
    let cancelled = false;
    setState((previous) => ({ candles: previous.candles, loading: true, error: null }));
    getSeries(symbol, interval, outputsize)
      .then((series) => {
        if (!cancelled) setState({ candles: series.candles, loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (!cancelled)
          setState({ candles: [], loading: false, error: error instanceof Error ? error.message : 'Could not load history.' });
      });
    return () => {
      cancelled = true;
    };
  }, [symbol, interval, outputsize, tick]);

  return state;
}
