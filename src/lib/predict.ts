import type { Candle } from './types';
import { linearRegression, macd, rsi, sma, dailyVolatility } from './indicators';

export interface Signal {
  id: string;
  label: string;
  /** -1 (bearish) .. +1 (bullish) */
  score: number;
  detail: string;
  weight: number;
}

export interface ForecastPoint {
  step: number;
  price: number;
  low: number;
  high: number;
}

export interface Backtest {
  samples: number;
  hitRate: number;
  meanAbsErrorPct: number;
}

export interface Prediction {
  horizon: number;
  target: number;
  expectedPct: number;
  confidence: number;
  volatility: number;
  ensemble: number;
  signals: Signal[];
  path: ForecastPoint[];
  backtest: Backtest | null;
}

const WEIGHTS = {
  trend: 0.22,
  momentum: 0.2,
  macd: 0.18,
  regression: 0.25,
  reversion: 0.15,
};

const clamp = (value: number, min = -1, max = 1) => Math.max(min, Math.min(max, Number.isFinite(value) ? value : 0));

/** The core engine: score the last close from five classic algorithms. */
function evaluate(closes: number[]): { signals: Signal[]; ensemble: number; vol: number; fit: number } {
  const close = closes[closes.length - 1];
  const vol = Math.max(dailyVolatility(closes), 0.002);
  const period20 = sma(closes, 20);
  const period5 = sma(closes, 5);
  const momentum10 = closes.length > 11 ? close / closes[closes.length - 11] - 1 : 0;
  const macdValue = macd(closes);
  const rsiValue = rsi(closes, 14);
  const regression = linearRegression(closes, 40);

  // Each score is scaled by volatility, so a move means the same thing in every market.
  const trendScore = clamp((close / period20 - 1 + (period5 / period20 - 1)) / (2 * vol));
  const momentumScore = clamp(momentum10 / (vol * Math.sqrt(10) * 1.5));
  const macdScore = clamp(macdValue.histogram / (close * vol * 1.5));
  const regressionScore = clamp((regression.slope / close) * 20 / (vol * 2)) * (0.4 + regression.r2 * 0.6);
  const reversionScore = clamp((50 - rsiValue) / 22) * 0.6;

  const signals: Signal[] = [
    {
      id: 'trend',
      label: 'Moving average trend',
      score: trendScore,
      weight: WEIGHTS.trend,
      detail: `5-day ${fmt(period5)} vs 20-day ${fmt(period20)}`,
    },
    {
      id: 'momentum',
      label: '10-day momentum',
      score: momentumScore,
      weight: WEIGHTS.momentum,
      detail: `${(momentum10 * 100).toFixed(2)}% over 10 sessions`,
    },
    {
      id: 'macd',
      label: 'MACD histogram',
      score: macdScore,
      weight: WEIGHTS.macd,
      detail: `line ${fmt(macdValue.line)}, signal ${fmt(macdValue.signal)}`,
    },
    {
      id: 'regression',
      label: 'Linear regression',
      score: regressionScore,
      weight: WEIGHTS.regression,
      detail: `${fmt(regression.slope)} per day, fit R² ${regression.r2.toFixed(2)}`,
    },
    {
      id: 'reversion',
      label: 'RSI mean reversion',
      score: reversionScore,
      weight: WEIGHTS.reversion,
      detail: `RSI(14) ${Number.isFinite(rsiValue) ? rsiValue.toFixed(1) : 'n/a'}`,
    },
  ];

  const ensemble = clamp(signals.reduce((sum, signal) => sum + signal.score * signal.weight, 0));
  return { signals, ensemble, vol, fit: regression.r2 };
}

function fmt(value: number): string {
  if (!Number.isFinite(value)) return 'n/a';
  return value >= 100 ? value.toFixed(1) : value.toFixed(2);
}

/**
 * Walk-forward test of the same engine: for each past session, predict the next
 * close from the history before it, then compare with what happened.
 */
export function backtest(candles: Candle[], horizon = 1, samples = 90): Backtest | null {
  const closes = candles.map((candle) => candle.close);
  const start = Math.max(45, closes.length - samples - horizon);
  const end = closes.length - horizon;
  if (end - start < 20) return null;
  let hits = 0;
  let total = 0;
  let error = 0;
  for (let i = start; i < end; i += 1) {
    const slice = closes.slice(Math.max(0, i - 120), i + 1);
    const { ensemble, vol } = evaluate(slice);
    const drift = ensemble * vol * 0.6;
    const predicted = closes[i] * Math.exp(drift * horizon);
    const actual = closes[i + horizon];
    const predictedChange = predicted - closes[i];
    const actualChange = actual - closes[i];
    if (predictedChange !== 0) {
      total += 1;
      if (Math.sign(predictedChange) === Math.sign(actualChange)) hits += 1;
      error += Math.abs(predicted - actual) / actual;
    }
  }
  if (total < 10) return null;
  return {
    samples: total,
    hitRate: (hits / total) * 100,
    meanAbsErrorPct: (error / total) * 100,
  };
}

export function predict(candles: Candle[], horizon: number): Prediction {
  const closes = candles.map((candle) => candle.close);
  const close = closes[closes.length - 1];
  const { signals, ensemble, vol, fit } = evaluate(closes);
  const dailyDrift = ensemble * vol * 0.6;
  const target = close * Math.exp(dailyDrift * horizon);

  const sameWay = signals
    .filter((signal) => signal.score !== 0)
    .reduce((sum, signal) => (Math.sign(signal.score) === Math.sign(ensemble) ? sum + signal.weight : sum), 0);
  const agreement = sameWay;
  const strength = Math.min(1, Math.abs(ensemble) / 0.45);
  const volPenalty = Math.max(0.35, Math.min(1, 1 - vol * 9));
  const confidence = Math.round(Math.max(5, Math.min(95, (agreement * 0.45 + strength * 0.3 + fit * 0.25) * 100 * volPenalty)));

  const path: ForecastPoint[] = [];
  for (let step = 1; step <= horizon; step += 1) {
    const price = close * Math.exp(dailyDrift * step);
    const band = price * vol * Math.sqrt(step) * 0.9;
    path.push({ step, price, low: Math.max(0.01, price - band), high: price + band });
  }

  return {
    horizon,
    target,
    expectedPct: (target / close - 1) * 100,
    confidence,
    volatility: vol * 100,
    ensemble,
    signals,
    path,
    backtest: backtest(candles, horizon),
  };
}
