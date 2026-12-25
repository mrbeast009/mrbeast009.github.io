// Global Tape data server logic.
// Gets real market data from Yahoo Finance and serves it to the web app.
// No API key and no database are needed. Results are cached in memory.
//
// This file only holds the request handler. Two small files use it:
// - server/index.mjs starts a normal server for local use and Render.
// - api/index.mjs is the function that runs on Vercel.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const YAHOO = 'https://query1.finance.yahoo.com';
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(__dirname, '..', 'dist');

// ---------- small cache ----------

const store = new Map();

function cached(key) {
  const hit = store.get(key);
  if (!hit) return undefined;
  if (hit.expires < Date.now()) {
    store.delete(key);
    return undefined;
  }
  return hit.value;
}

function save(key, value, ttl) {
  store.set(key, { expires: Date.now() + ttl, value });
  return value;
}

// Quotes live longer than the app's 60 second refresh, so a normal refresh
// reads the cache instead of waiting for the provider.
const QUOTE_TTL = 5 * 60_000;

// ---------- symbols ----------

const FIAT = new Set(['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD', 'CNY', 'CNH', 'SEK', 'NOK', 'DKK', 'INR', 'KRW', 'BRL', 'MXN', 'ZAR', 'HKD', 'SGD', 'TRY', 'RUB']);

function toYahoo(symbol) {
  const clean = String(symbol ?? '').trim().toUpperCase();
  if (!clean) return '';
  if (clean.includes('/')) {
    const [left, right] = clean.split('/');
    if (FIAT.has(left) && FIAT.has(right)) return `${left}${right}=X`;
    return `${left}-${right}`;
  }
  // Map the suffixes used in the app to the ones Yahoo Finance uses.
  if (clean.endsWith('.JSE')) return `${clean.slice(0, -4)}.JO`;
  if (/^[A-Z]+\.[A-C]$/.test(clean)) return clean.replace('.', '-');
  if (clean.endsWith('.NSE')) return `${clean.slice(0, -4)}.NS`;
  if (clean.endsWith('.BSE')) return `${clean.slice(0, -4)}.BO`;
  if (clean.endsWith('.SH')) return `${clean.slice(0, -3)}.SS`;
  return clean;
}

// ---------- yahoo helpers ----------

let crumbCache = { crumb: '', cookie: '', expires: 0 };

async function getCrumb() {
  if (crumbCache.crumb && crumbCache.expires > Date.now()) return crumbCache;
  const cookieResponse = await fetch('https://fc.yahoo.com', {
    headers: { 'User-Agent': UA },
    redirect: 'manual',
  });
  const raw = cookieResponse.headers.getSetCookie?.() ?? [];
  const cookie = raw.map((entry) => entry.split(';')[0]).join('; ');
  const response = await fetch(`${YAHOO}/v1/test/getcrumb`, {
    headers: { 'User-Agent': UA, Cookie: cookie },
  });
  const crumb = (await response.text()).trim();
  if (!crumb || crumb.startsWith('{')) throw new Error('Yahoo did not give a session key.');
  crumbCache = { crumb, cookie, expires: Date.now() + 20 * 60_000 };
  return crumbCache;
}

async function fetchJson(url, headers = {}) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12_000);
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'application/json', ...headers },
        signal: controller.signal,
      });
      if (response.status === 429) {
        await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
        lastError = new Error('Data provider is rate limiting. Try again in a moment.');
        continue;
      }
      if (!response.ok) throw new Error(`Data provider returned ${response.status}.`);
      return await response.json();
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError ?? new Error('Data request failed.');
}

function localTime(seconds, offset) {
  return new Date((seconds + (offset ?? 0)) * 1000).toISOString().slice(0, 16).replace('T', ' ');
}

const round = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.abs(number) >= 100 ? Math.round(number * 100) / 100 : Math.round(number * 10000) / 10000;
};

async function getChart(yahooSymbol, range, interval) {
  const key = `chart:${yahooSymbol}:${range}:${interval}`;
  const hit = cached(key);
  if (hit) return hit;
  const url = `${YAHOO}/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?range=${range}&interval=${interval}&includePrePost=false`;
  const body = await fetchJson(url);
  const result = body?.chart?.result?.[0];
  if (!result) {
    const message = body?.chart?.error?.description ?? 'No data for this symbol.';
    throw new Error(message);
  }
  const ttl = interval === '1d' || interval === '1wk' ? 5 * 60_000 : 60_000;
  return save(key, result, ttl);
}

function quoteFromMeta(symbol, meta) {
  const price = Number(meta.regularMarketPrice ?? 0);
  const previous = Number(meta.chartPreviousClose ?? meta.previousClose ?? price);
  const change = price - previous;
  const quote = {
    symbol: String(symbol).toUpperCase(),
    name: meta.longName || meta.shortName || String(symbol).toUpperCase(),
    exchange: meta.fullExchangeName || meta.exchangeName || '',
    currency: meta.currency || 'USD',
    price: round(price),
    change: round(change),
    percentChange: previous ? round((change / previous) * 100) : 0,
    open: round(meta.regularMarketOpen ?? 0),
    high: round(meta.regularMarketDayHigh ?? price),
    low: round(meta.regularMarketDayLow ?? price),
    previousClose: round(previous),
    volume: Number(meta.regularMarketVolume ?? 0),
    marketOpen: meta.marketState ? meta.marketState === 'REGULAR' : meta.currentTradingPeriod?.regular != null,
    updatedAt: Date.now(),
    source: 'live',
  };
  return quote;
}

async function getQuote(symbol) {
  const yahooSymbol = toYahoo(symbol);
  const key = `quote:${yahooSymbol}`;
  const hit = cached(key);
  if (hit) return hit;
  const chart = await getChart(yahooSymbol, '1d', '1d');
  return save(key, quoteFromMeta(symbol, chart.meta ?? {}), QUOTE_TTL);
}

async function getSparkBatch(symbols) {
  const list = symbols.map(toYahoo).filter(Boolean);
  const url = `${YAHOO}/v7/finance/spark?symbols=${list.map(encodeURIComponent).join(',')}&range=1d&interval=1d`;
  const body = await fetchJson(url);
  const rows = body?.spark?.result ?? [];
  const byYahoo = new Map(rows.map((row) => [String(row.symbol).toUpperCase(), row]));
  return symbols.map((symbol) => {
    const row = byYahoo.get(toYahoo(symbol));
    const meta = row?.response?.[0]?.meta ?? row?.response?.[0] ?? null;
    if (!meta) return null;
    const quote = quoteFromMeta(symbol, meta);
    save(`quote:${toYahoo(symbol)}`, quote, QUOTE_TTL);
    return quote;
  });
}

async function getSeries(symbol, interval, outputsize) {
  const yahooSymbol = toYahoo(symbol);
  const size = Number(outputsize) || 260;
  const range = (() => {
    if (interval === '5min') return '1d';
    if (interval === '15min') return '5d';
    if (interval === '1h') return '1mo';
    if (interval === '1week') return '5y';
    if (size <= 40) return '1mo';
    if (size <= 140) return '6mo';
    return '1y';
  })();
  const yInterval = interval === '1day' ? '1d' : interval === '1week' ? '1wk' : interval.replace('min', 'm');
  const chart = await getChart(yahooSymbol, range, yInterval);
  const timestamps = chart.timestamp ?? [];
  const row = chart.indicators?.quote?.[0] ?? {};
  const offset = chart.meta?.gmtoffset ?? 0;
  const candles = [];
  for (let i = 0; i < timestamps.length; i += 1) {
    const close = Number(row.close?.[i]);
    if (!Number.isFinite(close) || close === 0) continue;
    const open = Number(row.open?.[i] ?? close);
    const stamp = localTime(timestamps[i], offset);
    candles.push({
      time: interval === '1day' || interval === '1week' ? stamp.slice(0, 10) : stamp,
      open: round(open),
      high: round(row.high?.[i] ?? close),
      low: round(row.low?.[i] ?? close),
      close: round(close),
      volume: Number(row.volume?.[i] ?? 0),
    });
  }
  if (candles.length < 2) throw new Error('Not enough history for this symbol on this timeframe.');
  return { symbol: String(symbol).toUpperCase(), interval, candles, source: 'live' };
}

async function getFundamentals(symbol) {
  const yahooSymbol = toYahoo(symbol);
  const key = `fund:${yahooSymbol}`;
  const hit = cached(key);
  if (hit) return hit;

  const { crumb, cookie } = await getCrumb();
  const url = `${YAHOO}/v10/finance/quoteSummary/${encodeURIComponent(yahooSymbol)}?modules=summaryDetail,defaultKeyStatistics,price&crumb=${encodeURIComponent(crumb)}`;
  const body = await fetchJson(url, { Cookie: cookie });
  const result = body?.quoteSummary?.result?.[0];
  if (!result) throw new Error('No fundamentals for this symbol.');

  const raw = (value) => {
    if (value && typeof value === 'object' && 'raw' in value) return Number(value.raw);
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  };

  const summary = result.summaryDetail ?? {};
  const stats = result.defaultKeyStatistics ?? {};
  const price = result.price ?? {};

  const marketCap = raw(summary.marketCap) ?? raw(price.marketCap);
  const peRatio = raw(summary.trailingPE) ?? raw(stats.forwardPE);
  const eps = raw(stats.trailingEps) ?? raw(stats.forwardEps);
  let dividendYield = raw(summary.dividendYield);
  if (dividendYield !== null && dividendYield > 1) dividendYield /= 100;

  const currency = price.currency ?? 'USD';
  const value = {
    symbol: String(symbol).toUpperCase(),
    marketCap,
    peRatio,
    eps,
    dividendYield: dividendYield === null ? null : dividendYield * 100,
    currency,
    source: 'live',
    note: marketCap === null && peRatio === null ? 'No company fundamentals for this asset type.' : undefined,
  };
  return save(key, value, 30 * 60_000);
}

async function getNews(symbol) {
  const yahooSymbol = toYahoo(symbol);
  const key = `news:${yahooSymbol}`;
  const hit = cached(key);
  if (hit) return hit;

  const url = `${YAHOO}/v1/finance/search?q=${encodeURIComponent(yahooSymbol)}&quotesCount=0&newsCount=12`;
  const body = await fetchJson(url);
  const rows = Array.isArray(body?.news) ? body.news : [];
  const items = rows
    .filter((row) => row.title)
    .map((row, index) => ({
      id: row.uuid ?? `${yahooSymbol}-${index}`,
      headline: String(row.title),
      source: row.publisher ?? 'Yahoo Finance',
      publishedAt: Number(row.providerPublishTime ?? 0) * 1000,
      url: row.link,
    }));
  const value = {
    items,
    note: items.length ? undefined : 'No headlines found for this symbol.',
  };
  return save(key, value, 10 * 60_000);
}

// ---------- routes ----------

async function handleQuotes(params, response) {
  const symbols = (params.get('symbols') ?? '')
    .split(',')
    .map((entry) => entry.trim().toUpperCase())
    .filter(Boolean)
    .slice(0, 140);
  if (!symbols.length) return sendJson(response, 400, { error: 'No symbols given.' });

  const quotes = {};
  const errors = {};
  const missing = [];

  for (const symbol of symbols) {
    const hit = cached(`quote:${toYahoo(symbol)}`);
    if (hit) quotes[symbol] = hit;
    else missing.push(symbol);
  }

  // Yahoo returns many quotes in one call, which keeps the first screen fast.
  for (let i = 0; i < missing.length; i += 15) {
    const chunk = missing.slice(i, i + 15);
    try {
      const rows = await getSparkBatch(chunk);
      rows.forEach((quote, index) => {
        if (quote) quotes[chunk[index]] = quote;
      });
    } catch {
      // Fall back to one call per symbol below.
    }
  }

  const left = missing.filter((symbol) => !quotes[symbol]);
  let index = 0;
  const worker = async () => {
    while (index < left.length) {
      const symbol = left[index];
      index += 1;
      try {
        quotes[symbol] = await getQuote(symbol);
      } catch (error) {
        errors[symbol] = error instanceof Error ? error.message : 'Quote failed.';
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(6, left.length) }, worker));
  sendJson(response, 200, { quotes, errors });
}

function sendJson(response, status, body) {
  const text = JSON.stringify(body);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(text);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
};

function serveStatic(pathname, response) {
  const target = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const file = path.join(DIST, target);
  const safe = file.startsWith(DIST) && fs.existsSync(file) && fs.statSync(file).isFile();
  if (safe) {
    response.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(response);
    return;
  }
  const index = path.join(DIST, 'index.html');
  if (fs.existsSync(index)) {
    response.writeHead(200, { 'Content-Type': MIME['.html'] });
    fs.createReadStream(index).pipe(response);
    return;
  }
  response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end('Not found. Run "npm run build" first to serve the app from this server.');
}

export async function handle(request, response) {
  const raw = (request.url ?? '/').replace(/^\/api\/index\/?/, '/api/');
  const host = request.headers.host ?? request.headers['x-forwarded-host'] ?? 'localhost';
  const url = new URL(raw, `http://${host}`);
  const params = url.searchParams;

  try {
    if (url.pathname === '/api/health') {
      sendJson(response, 200, { ok: true, provider: 'Yahoo Finance', time: Date.now() });
      return;
    }
    if (url.pathname === '/api/quotes') {
      await handleQuotes(params, response);
      return;
    }
    if (url.pathname === '/api/series') {
      const symbol = params.get('symbol') ?? '';
      const interval = params.get('interval') ?? '1day';
      const size = Number(params.get('size') ?? 260);
      sendJson(response, 200, await getSeries(symbol, interval, size));
      return;
    }
    if (url.pathname === '/api/fundamentals') {
      sendJson(response, 200, await getFundamentals(params.get('symbol') ?? ''));
      return;
    }
    if (url.pathname === '/api/news') {
      sendJson(response, 200, await getNews(params.get('symbol') ?? ''));
      return;
    }
    if (url.pathname.startsWith('/api/')) {
      sendJson(response, 404, { error: 'Unknown endpoint.' });
      return;
    }
    serveStatic(url.pathname, response);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Request failed.';
    if (url.pathname.startsWith('/api/')) sendJson(response, 502, { error: message });
    else serveStatic(url.pathname, response);
  }
}
