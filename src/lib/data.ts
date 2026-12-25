import type { Candle, Fundamentals, Interval, Quote, Series } from './types';
import { demoQuote, demoSeries } from './demo';
import { lookup } from './symbols';
import { mulberry32, seedOf } from './random';

// The app talks to its own data server (server/index.mjs), which gets real
// market data from Yahoo Finance. If the server is not reachable the app falls
// back to the built-in demo feed so the interface still works.
let live = false;
try {
  const health = await fetch('/api/health');
  live = health.ok;
} catch {
  live = false;
}

export const isLive = live;
export const providerName = isLive ? 'Yahoo Finance (live)' : 'Demo feed';

const QUOTE_TTL = isLive ? 15_000 : 4_000;
const SERIES_TTL = isLive ? 45_000 : 3 * 60_000;

type Entry<T> = { expires: number; value: T };
const quoteCache = new Map<string, Entry<Quote>>();
const seriesCache = new Map<string, Entry<Series>>();
const inflight = new Map<string, Promise<unknown>>();

function cached<T>(store: Map<string, Entry<T>>, key: string): T | undefined {
  const hit = store.get(key);
  if (!hit) return undefined;
  if (hit.expires < Date.now()) {
    store.delete(key);
    return undefined;
  }
  return hit.value;
}

async function getJson<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const url = new URL(path, window.location.origin);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, String(value)));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    const body = (await response.json()) as T & { error?: string };
    if (!response.ok) throw new Error(body.error ?? `Data request failed (${response.status}).`);
    if (body.error) throw new Error(body.error);
    return body;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw new Error('The data server took too long to answer.');
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

const num = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

async function demoQuoteFor(symbol: string): Promise<Quote> {
  const series = await getSeries(symbol, '1day', 90);
  return demoQuote(symbol, series.candles);
}

/** Quotes for many symbols at once. Failed symbols land in `errors`. */
export async function getQuotes(symbols: string[]): Promise<{ quotes: Record<string, Quote>; errors: Record<string, string> }> {
  const unique = Array.from(new Set(symbols.map((symbol) => symbol.toUpperCase())));
  const quotes: Record<string, Quote> = {};
  const errors: Record<string, string> = {};
  const missing: string[] = [];

  unique.forEach((symbol) => {
    const hit = cached(quoteCache, symbol);
    if (hit) quotes[symbol] = hit;
    else missing.push(symbol);
  });
  if (!missing.length) return { quotes, errors };

  if (!isLive) {
    await Promise.all(
      missing.map(async (symbol) => {
        try {
          const quote = await demoQuoteFor(symbol);
          quoteCache.set(symbol, { expires: Date.now() + QUOTE_TTL, value: quote });
          quotes[symbol] = quote;
        } catch {
          errors[symbol] = 'No demo data';
        }
      }),
    );
    return { quotes, errors };
  }

  const body = await getJson<{ quotes: Record<string, Quote>; errors: Record<string, string> }>('/api/quotes', {
    symbols: missing.join(','),
  });

  Object.entries(body.quotes ?? {}).forEach(([symbol, quote]) => {
    const fixed: Quote = {
      ...quote,
      price: num(quote.price),
      change: num(quote.change),
      percentChange: num(quote.percentChange),
      open: num(quote.open),
      high: num(quote.high),
      low: num(quote.low),
      previousClose: num(quote.previousClose),
      volume: num(quote.volume),
      updatedAt: Date.now(),
      source: 'live',
    };
    quoteCache.set(symbol.toUpperCase(), { expires: Date.now() + QUOTE_TTL, value: fixed });
    quotes[symbol.toUpperCase()] = fixed;
  });
  Object.entries(body.errors ?? {}).forEach(([symbol, message]) => {
    errors[symbol.toUpperCase()] = message;
  });

  return { quotes, errors };
}

export async function getQuote(symbol: string): Promise<Quote> {
  const result = await getQuotes([symbol]);
  const quote = result.quotes[symbol.toUpperCase()];
  if (!quote) throw new Error(result.errors[symbol.toUpperCase()] ?? 'Quote not available');
  return quote;
}

export async function getSeries(symbol: string, interval: Interval = '1day', outputsize = 260): Promise<Series> {
  const key = symbol.toUpperCase();
  const cacheKey = `${key}:${interval}:${outputsize}`;
  const hit = cached(seriesCache, cacheKey);
  if (hit) return hit;

  const pending = inflight.get(cacheKey);
  if (pending) return pending as Promise<Series>;

  const load = (async (): Promise<Series> => {
    let series: Series;
    if (!isLive) {
      series = demoSeries(key, interval, outputsize);
    } else {
      const raw = await getJson<{ candles: Candle[] }>('/api/series', { symbol: key, interval, size: outputsize });
      const candles = (raw.candles ?? []).filter((candle) => Number.isFinite(candle.close) && candle.close > 0);
      if (candles.length < 2) throw new Error('Not enough history for this symbol on this timeframe.');
      series = { symbol: key, interval, candles, source: 'live' };
    }
    seriesCache.set(cacheKey, { expires: Date.now() + SERIES_TTL, value: series });
    return series;
  })();

  inflight.set(cacheKey, load);
  try {
    return await load;
  } finally {
    inflight.delete(cacheKey);
  }
}

// ---------- fundamentals ----------

const fundamentalsCache = new Map<string, Entry<Fundamentals>>();
const FUNDAMENTALS_TTL = isLive ? 10 * 60_000 : 10 * 60_000;

const DEMO_MARKET_CAP: Record<string, number> = {
  AAPL: 3.5e12,
  MSFT: 3.2e12,
  NVDA: 3.4e12,
  GOOGL: 2.2e12,
  AMZN: 2.1e12,
  META: 1.4e12,
  TSLA: 8.0e11,
  'BRK.B': 1.0e12,
  V: 6.3e11,
  JPM: 6.5e11,
  JNJ: 3.8e11,
  XOM: 5.1e11,
  WMT: 6.6e11,
  NFLX: 3.1e11,
  AMD: 2.4e11,
  'SAP.DE': 3.1e11,
  'ASML.AS': 3.4e11,
  'MC.PA': 3.3e11,
  'NESN.SW': 2.3e11,
  '0700.HK': 3.4e12,
  '7203.T': 4.4e13,
  '005930.KS': 5.0e14,
};

function demoFundamentals(symbol: string, quote: Quote): Fundamentals {
  const listed = lookup(symbol);
  if (listed && (listed.kind === 'crypto' || listed.kind === 'fx')) {
    return {
      symbol,
      marketCap: null,
      peRatio: null,
      eps: null,
      dividendYield: null,
      currency: quote.currency,
      source: 'unavailable',
      note: 'No company fundamentals for this asset type.',
    };
  }
  const rand = mulberry32(seedOf(symbol));
  const shares = 80_000_000 + rand() * 4_200_000_000;
  const marketCap = DEMO_MARKET_CAP[symbol] ?? quote.price * shares;
  const peRatio = 7 + rand() * 34;
  const dividend = rand() < 0.4 ? 0 : 0.4 + rand() * 3.6;
  return {
    symbol,
    marketCap,
    peRatio,
    eps: quote.price / peRatio,
    dividendYield: dividend,
    currency: quote.currency,
    source: 'demo',
    note: 'Simulated figures from the demo feed.',
  };
}

export async function getFundamentals(symbol: string): Promise<Fundamentals> {
  const key = symbol.toUpperCase();
  const hit = cached(fundamentalsCache, key);
  if (hit) return hit;

  const store = (value: Fundamentals): Fundamentals => {
    fundamentalsCache.set(key, { expires: Date.now() + FUNDAMENTALS_TTL, value });
    return value;
  };

  if (!isLive) {
    const quote = await getQuote(key).catch(() => null);
    if (!quote) {
      return store({
        symbol: key,
        marketCap: null,
        peRatio: null,
        eps: null,
        dividendYield: null,
        currency: 'USD',
        source: 'unavailable',
        note: 'Quote not available, so fundamentals cannot load.',
      });
    }
    return store(demoFundamentals(key, quote));
  }

  try {
    const body = await getJson<Omit<Fundamentals, 'symbol'>>('/api/fundamentals', { symbol: key });
    return store({
      ...body,
      symbol: key,
      marketCap: body.marketCap === null ? null : num(body.marketCap),
      peRatio: body.peRatio === null ? null : num(body.peRatio),
      eps: body.eps === null ? null : num(body.eps),
      dividendYield: body.dividendYield === null ? null : num(body.dividendYield),
      currency: body.currency ?? 'USD',
      source: body.source === 'live' ? 'live' : 'unavailable',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Fundamentals request failed.';
    return store({
      symbol: key,
      marketCap: null,
      peRatio: null,
      eps: null,
      dividendYield: null,
      currency: 'USD',
      source: 'unavailable',
      note: message,
    });
  }
}

export function clearCache(): void {
  quoteCache.clear();
  seriesCache.clear();
  fundamentalsCache.clear();
  inflight.clear();
}
