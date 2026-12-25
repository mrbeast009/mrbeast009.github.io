export type Source = 'live' | 'demo';

export type Interval = '5min' | '15min' | '1h' | '1day' | '1week';

export type AssetKind = 'equity' | 'etf' | 'crypto' | 'fx';

export interface Candle {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Quote {
  symbol: string;
  name: string;
  exchange: string;
  currency: string;
  price: number;
  change: number;
  percentChange: number;
  open: number;
  high: number;
  low: number;
  previousClose: number;
  volume: number;
  marketOpen: boolean;
  updatedAt: number;
  source: Source;
}

export interface Series {
  symbol: string;
  interval: Interval;
  candles: Candle[];
  source: Source;
}

export interface Listed {
  symbol: string;
  name: string;
  exchange: string;
  region: string;
  sector?: string;
  kind: AssetKind;
  short?: string;
}

export interface Position {
  symbol: string;
  quantity: number;
  averageCost: number;
}

export interface PriceAlert {
  id: string;
  symbol: string;
  direction: 'above' | 'below';
  price: number;
  createdAt: number;
}

export interface QuoteMap {
  quotes: Record<string, Quote>;
  errors: Record<string, string>;
}

export interface Fundamentals {
  symbol: string;
  marketCap: number | null;
  peRatio: number | null;
  eps: number | null;
  dividendYield: number | null;
  currency: string;
  source: Source | 'unavailable';
  note?: string;
}

export interface NewsItem {
  id: string;
  headline: string;
  source: string;
  publishedAt: number;
  url?: string;
  summary?: string;
}
