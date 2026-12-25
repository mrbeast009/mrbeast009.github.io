import type { Candle, Interval, Quote, Series } from './types';
import { currencyFor, lookup } from './symbols';
import { mulberry32, seedOf } from './random';

const round2 = (value: number) => Math.round(value * 100) / 100;

/** Believable last prices for well-known tickers, so the demo reads like a real tape. */
const TARGET_PRICE: Record<string, number> = {
  SPY: 592,
  QQQ: 512,
  DIA: 438,
  IWM: 226,
  VGK: 67,
  EWU: 35,
  EWG: 34,
  EWJ: 71,
  INDA: 53,
  FXI: 28,
  EWZ: 26,
  EWA: 24,
  AAPL: 232,
  MSFT: 428,
  NVDA: 134,
  GOOGL: 168,
  AMZN: 195,
  META: 512,
  TSLA: 248,
  AMD: 152,
  AVGO: 172,
  NFLX: 712,
  JPM: 224,
  GS: 506,
  V: 288,
  XOM: 118,
  JNJ: 158,
  WMT: 82,
  DIS: 96,
  BA: 156,
  CAT: 352,
  'BRK.B': 452,
  'SAP.DE': 232,
  'SIE.DE': 176,
  'ALV.DE': 292,
  'MC.PA': 664,
  'OR.PA': 402,
  'TTE.PA': 62,
  'AIR.PA': 156,
  'ASML.AS': 742,
  'SHEL.L': 28,
  'AZN.L': 122,
  'HSBA.L': 7.2,
  'NESN.SW': 88,
  'NOVN.SW': 96,
  'SAN.MC': 4.6,
  'ENI.MI': 14,
  'VOLV-B.ST': 268,
  'DSV.CO': 1184,
  'PKN.WA': 62,
  '7203.T': 2840,
  '6758.T': 2920,
  '9984.T': 8840,
  '005930.KS': 57400,
  '0700.HK': 384,
  '9988.HK': 82,
  '600519.SS': 1580,
  '601318.SS': 48,
  'RELIANCE.NSE': 1290,
  'INFY.NSE': 1840,
  'HDFCBANK.NSE': 1720,
  'BHP.AX': 44,
  'CBA.AX': 154,
  'D05.SI': 38,
  'PTT.BK': 34,
  'BBCA.JK': 9800,
  'SHOP.TO': 156,
  'RY.TO': 172,
  'PETR4.SA': 38,
  'VALE3.SA': 62,
  'NPN.JSE': 3280,
  'WALMEX.MX': 62,
  'BTC/USD': 96400,
  'ETH/USD': 3320,
  'SOL/USD': 192,
  'EUR/USD': 1.0485,
  'USD/JPY': 156.4,
  'GBP/USD': 1.252,
  'XAU/USD': 2648,
  'WTI/USD': 71.4,
};

function basePrice(symbol: string): number {
  const listed = lookup(symbol);
  const seed = seedOf(symbol);
  if (listed?.kind === 'fx') return symbol.startsWith('XAU') ? 2400 + (seed % 200) : 0.8 + (seed % 160) / 100;
  if (listed?.kind === 'crypto') return 200 + (seed % 60000) / 10;
  return 15 + (seed % 48000) / 100;
}

function dayString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const DAILY_TOTAL = 1400;
const fullHistory = new Map<string, Candle[]>();

/** Daily history, built from a stable seed so every timeframe ends on the same close. */
function allDaily(symbol: string): Candle[] {
  const hit = fullHistory.get(symbol);
  if (hit) return hit;
  const candles = buildDaily(symbol, DAILY_TOTAL);
  fullHistory.set(symbol, candles);
  return candles;
}

function dailyCandles(symbol: string, points: number): Candle[] {
  return allDaily(symbol).slice(-points);
}

function buildDaily(symbol: string, points: number): Candle[] {
  const rand = mulberry32(seedOf(symbol));
  const drift = (rand() - 0.42) * 0.0016;
  const vol = 0.008 + rand() * 0.018;
  const cycle = 12 + Math.floor(rand() * 40);
  let price = basePrice(symbol);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - Math.round(points * 1.45));
  const candles: Candle[] = [];

  for (let d = 0; candles.length < points; d += 1) {
    const day = new Date(start);
    day.setDate(start.getDate() + d);
    const weekday = day.getDay();
    if (weekday === 0 || weekday === 6) continue;
    const shock = (rand() - 0.5) * 2 * vol;
    const wave = Math.sin((d / cycle) * Math.PI * 2) * vol * 0.8;
    const open = price;
    price = Math.max(0.4, price * (1 + drift + shock + wave));
    const close = price;
    const high = Math.max(open, close) * (1 + rand() * vol * 0.6);
    const low = Math.min(open, close) * (1 - rand() * vol * 0.6);
    candles.push({
      time: dayString(day),
      open: round2(open),
      high: round2(high),
      low: round2(low),
      close: round2(close),
      volume: Math.round(200000 + rand() * 9000000),
    });
  }

  const target = TARGET_PRICE[symbol] ?? basePrice(symbol);
  const lastClose = candles[candles.length - 1].close;
  const factor = lastClose > 0 ? target / lastClose : 1;
  const digits = target < 10 ? 4 : 2;
  const scale = (value: number) => Math.round(value * factor * 10 ** digits) / 10 ** digits;
  return candles.map((candle) => ({
    ...candle,
    open: scale(candle.open),
    high: scale(candle.high),
    low: scale(candle.low),
    close: scale(candle.close),
  }));
}

function aggregate(candles: Candle[], size: number): Candle[] {
  const out: Candle[] = [];
  for (let i = 0; i < candles.length; i += size) {
    const slice = candles.slice(i, i + size);
    if (!slice.length) continue;
    out.push({
      time: slice[0].time,
      open: slice[0].open,
      close: slice[slice.length - 1].close,
      high: Math.max(...slice.map((c) => c.high)),
      low: Math.min(...slice.map((c) => c.low)),
      volume: slice.reduce((sum, c) => sum + c.volume, 0),
    });
  }
  return out;
}

const INTRADAY_MINUTES: Record<string, number> = { '5min': 5, '15min': 15, '1h': 60 };

function intradayCandles(symbol: string, interval: Interval, points: number): Candle[] {
  const minutes = INTRADAY_MINUTES[interval] ?? 5;
  const closes = allDaily(symbol);
  const anchor = closes[closes.length - 1].close;
  const digits = anchor < 10 ? 4 : 2;
  const roundPrice = (value: number) => Math.round(value * 10 ** digits) / 10 ** digits;
  const rand = mulberry32(seedOf(symbol + interval));
  const stepVol = minutes === 5 ? 0.0011 : minutes === 15 ? 0.0021 : 0.0045;
  const raw: number[] = [1];
  for (let i = 1; i < points; i += 1) {
    raw.push(raw[i - 1] * (1 + (rand() - 0.5) * 2 * stepVol + Math.sin(i / 18) * stepVol * 0.5));
  }
  const scale = anchor / raw[raw.length - 1];
  const now = new Date();
  now.setSeconds(0, 0);
  const candles: Candle[] = [];
  for (let i = 0; i < points; i += 1) {
    const at = new Date(now.getTime() - (points - 1 - i) * minutes * 60_000);
    const open = raw[Math.max(0, i - 1)] * scale;
    const close = raw[i] * scale;
    const wick = close * stepVol * 0.8;
    candles.push({
      time: `${dayString(at)}T${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`,
      open: roundPrice(open),
      high: roundPrice(Math.max(open, close) + wick),
      low: roundPrice(Math.min(open, close) - wick),
      close: roundPrice(close),
      volume: Math.round(30000 + rand() * 1200000),
    });
  }
  return candles;
}

export function demoSeries(symbol: string, interval: Interval, points = 260): Series {
  let candles: Candle[];
  if (interval === '1week') candles = aggregate(allDaily(symbol), 5).slice(-points);
  else if (interval === '1day') candles = dailyCandles(symbol, points);
  else candles = intradayCandles(symbol, interval, points);
  return { symbol, interval, candles, source: 'demo' };
}

export function demoQuote(symbol: string, candles: Candle[]): Quote {
  const last = candles[candles.length - 1];
  const previous = candles[candles.length - 2] ?? last;
  const bucket = Math.floor(Date.now() / 4000);
  const rand = mulberry32(seedOf(symbol) + bucket);
  const digits = last.close < 10 ? 4 : 2;
  const roundPrice = (value: number) => Math.round(value * 10 ** digits) / 10 ** digits;
  const price = roundPrice(last.close * (1 + (rand() - 0.5) * 0.004));
  const change = roundPrice(price - previous.close);
  const listed = lookup(symbol);
  const high = Math.max(last.high, price);
  const low = Math.min(last.low, price);
  return {
    symbol,
    name: listed?.name ?? symbol,
    exchange: listed?.exchange ?? 'Demo feed',
    currency: listed?.kind === 'equity' ? currencyFor(symbol) : 'USD',
    price,
    change,
    percentChange: previous.close ? (change / previous.close) * 100 : 0,
    open: last.open,
    high: roundPrice(high),
    low: roundPrice(low),
    previousClose: previous.close,
    volume: last.volume,
    marketOpen: true,
    updatedAt: Date.now(),
    source: 'demo',
  };
}
