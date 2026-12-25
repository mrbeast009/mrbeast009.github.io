import type { Candle } from './types';

export function sma(values: number[], period: number): number {
  if (values.length < period) return NaN;
  let sum = 0;
  for (let i = values.length - period; i < values.length; i += 1) sum += values[i];
  return sum / period;
}

export function smaSeries(values: number[], period: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < values.length; i += 1) {
    if (i + 1 < period) {
      out.push(NaN);
      continue;
    }
    out.push(sma(values.slice(0, i + 1), period));
  }
  return out;
}

export function emaSeries(values: number[], period: number): number[] {
  if (!values.length) return [];
  const k = 2 / (period + 1);
  const out: number[] = [values[0]];
  for (let i = 1; i < values.length; i += 1) out.push(values[i] * k + out[i - 1] * (1 - k));
  return out;
}

export function macd(values: number[], fast = 12, slow = 26, signal = 9) {
  if (values.length < slow + signal) return { line: NaN, signal: NaN, histogram: NaN };
  const fastLine = emaSeries(values, fast);
  const slowLine = emaSeries(values, slow);
  const line = fastLine.map((value, index) => value - slowLine[index]);
  const signalLine = emaSeries(line.slice(slow - 1), signal);
  const currentLine = line[line.length - 1];
  const currentSignal = signalLine[signalLine.length - 1];
  return { line: currentLine, signal: currentSignal, histogram: currentLine - currentSignal };
}

export function rsi(values: number[], period = 14): number {
  if (values.length < period + 1) return NaN;
  let gain = 0;
  let loss = 0;
  for (let i = values.length - period; i < values.length; i += 1) {
    const diff = values[i] - values[i - 1];
    if (diff >= 0) gain += diff;
    else loss -= diff;
  }
  const avgGain = gain / period;
  const avgLoss = loss / period;
  if (avgLoss === 0) return 100;
  return 100 - 100 / (1 + avgGain / avgLoss);
}

export interface Regression {
  slope: number;
  intercept: number;
  r2: number;
}

export function linearRegression(values: number[], period = 40): Regression {
  const window = values.slice(-period);
  const n = window.length;
  if (n < 3) return { slope: 0, intercept: values[values.length - 1] ?? 0, r2: 0 };
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i += 1) {
    sumX += i;
    sumY += window[i];
    sumXY += i * window[i];
    sumXX += i * i;
  }
  const denom = n * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  const meanY = sumY / n;
  let ssTot = 0;
  let ssRes = 0;
  for (let i = 0; i < n; i += 1) {
    const predicted = slope * i + intercept;
    ssTot += (window[i] - meanY) ** 2;
    ssRes += (window[i] - predicted) ** 2;
  }
  const r2 = ssTot === 0 ? 0 : 1 - ssRes / ssTot;
  return { slope, intercept, r2: Math.max(0, Math.min(1, r2)) };
}

export function dailyVolatility(values: number[], period = 60): number {
  const window = values.slice(-(period + 1));
  if (window.length < 3) return 0.01;
  const returns: number[] = [];
  for (let i = 1; i < window.length; i += 1) returns.push(Math.log(window[i] / window[i - 1]));
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((a, b) => a + (b - mean) ** 2, 0) / (returns.length - 1);
  return Math.sqrt(Math.max(variance, 1e-8));
}

export function atr(candles: Candle[], period = 14): number {
  if (candles.length < period + 1) return NaN;
  let sum = 0;
  for (let i = candles.length - period; i < candles.length; i += 1) {
    const previous = candles[i - 1].close;
    const trueRange = Math.max(candles[i].high - candles[i].low, Math.abs(candles[i].high - previous), Math.abs(candles[i].low - previous));
    sum += trueRange;
  }
  return sum / period;
}

export function stdev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

export interface Range52 {
  high: number;
  low: number;
  position: number;
}

export function range52(candles: Candle[], period = 252): Range52 {
  const window = candles.slice(-period);
  if (!window.length) return { high: NaN, low: NaN, position: 50 };
  const high = Math.max(...window.map((candle) => candle.high));
  const low = Math.min(...window.map((candle) => candle.low));
  const close = window[window.length - 1].close;
  const position = high > low ? ((close - low) / (high - low)) * 100 : 50;
  return { high, low, position: Math.max(0, Math.min(100, position)) };
}

export function changeOver(candles: Candle[], sessions: number): number {
  if (candles.length <= sessions) return NaN;
  const now = candles[candles.length - 1].close;
  const then = candles[candles.length - 1 - sessions].close;
  return (now / then - 1) * 100;
}
