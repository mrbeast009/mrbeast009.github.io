import { getQuote, getSeries, isLive } from './data';
import { lookup } from './symbols';
import { compact, money, pct } from './format';
import { changeOver, range52, rsi, sma } from './indicators';
import type { Candle, NewsItem, Quote } from './types';

export const isNewsLive = isLive;
export const newsProvider = isNewsLive ? 'Yahoo Finance news' : 'Demo headlines';

interface Result {
  items: NewsItem[];
  source: 'live' | 'demo';
  note?: string;
}

const cache = new Map<string, { expires: number; value: Result }>();
const TTL = 5 * 60_000;

function demoHeadlines(symbol: string, candles: Candle[], quote: Quote | null): NewsItem[] {
  const listed = lookup(symbol);
  const name = listed?.name ?? quote?.name ?? symbol;
  const name_ = name.replace(/\s+(Inc\.|Corp\.|plc|AG|SA|SE|Ltd\.?|Co\.)$/i, '');
  const closes = candles.map((candle) => candle.close);
  const last = closes[closes.length - 1] ?? quote?.price ?? 0;
  const day = quote?.percentChange ?? 0;
  const five = changeOver(candles, 5);
  const month = changeOver(candles, 21);
  const year = range52(candles);
  const rsiValue = rsi(closes, 14);
  const sma50 = sma(closes, 50);
  const volumes = candles.slice(-20).map((candle) => candle.volume);
  const averageVolume = volumes.length ? volumes.reduce((a, b) => a + b, 0) / volumes.length : 0;
  const volume = quote?.volume ?? candles[candles.length - 1]?.volume ?? 0;
  const now = Date.now();

  const rows: Array<{ headline: string; source: string }> = [
    {
      headline: `${symbol} trades at ${money(last, quote?.currency ?? 'USD')}, ${pct(day)} in the latest session`,
      source: 'Demo tape',
    },
    {
      headline: `${name_} moves ${pct(month)} over one month and ${pct(five)} over five sessions`,
      source: 'Demo performance',
    },
    {
      headline: `Session volume ${compact(volume)} against a 20-day average of ${compact(averageVolume)}`,
      source: 'Demo tape',
    },
    {
      headline: `RSI (14) reads ${Number.isFinite(rsiValue) ? rsiValue.toFixed(1) : '—'}: ${
        rsiValue >= 70 ? 'overbought' : rsiValue <= 30 ? 'oversold' : 'neutral momentum'
      }`,
      source: 'Demo technicals',
    },
    {
      headline: `${symbol} is ${year.position.toFixed(0)}% up its 52-week range of ${money(year.low, quote?.currency ?? 'USD')} to ${money(
        year.high,
        quote?.currency ?? 'USD',
      )}`,
      source: 'Demo technicals',
    },
    {
      headline: `Price ${last >= sma50 ? 'above' : 'below'} the 50-day average at ${money(sma50, quote?.currency ?? 'USD')}`,
      source: 'Demo technicals',
    },
  ];

  return rows.map((row, index) => ({
    id: `${symbol}-demo-${index}`,
    headline: row.headline,
    source: row.source,
    publishedAt: now - index * 47 * 60_000,
  }));
}

export async function getNews(symbol: string): Promise<Result> {
  const key = symbol.toUpperCase();
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;

  let result: Result;
  if (!isNewsLive) {
    const [series, quote] = await Promise.all([
      getSeries(key, '1day', 260).catch(() => null),
      getQuote(key).catch(() => null),
    ]);
    const candles: Candle[] = series?.candles ?? [];
    if (candles.length < 20) return { items: [], source: 'demo' };
    result = { items: demoHeadlines(key, candles, quote), source: 'demo' };
  } else {
    try {
      const response = await fetch(`/api/news?symbol=${encodeURIComponent(key)}`);
      const body = (await response.json()) as { items?: NewsItem[]; note?: string; error?: string };
      if (!response.ok) throw new Error(body.error ?? `News request failed (${response.status}).`);
      const items = Array.isArray(body.items) ? body.items : [];
      result = items.length
        ? { items, source: 'live' }
        : { items: [], source: 'live', note: body.note ?? 'No headlines found for this symbol.' };
    } catch (error) {
      result = {
        items: [],
        source: 'live',
        note: error instanceof Error ? error.message : 'News request failed.',
      };
    }
  }

  cache.set(key, { expires: Date.now() + TTL, value: result });
  return result;
}
