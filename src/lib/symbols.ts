import type { Listed } from './types';

const equity = (symbol: string, name: string, exchange: string, region: string, sector: string): Listed => ({
  symbol,
  name,
  exchange,
  region,
  sector,
  kind: 'equity',
});

const etf = (symbol: string, name: string, region: string, short: string): Listed => ({
  symbol,
  name,
  exchange: 'ETF',
  region,
  kind: 'etf',
  short,
});

export const INDEX_PROXIES: Listed[] = [
  etf('SPY', 'SPDR S&P 500 ETF Trust', 'United States', 'S&P 500'),
  etf('QQQ', 'Invesco QQQ Trust', 'United States', 'Nasdaq 100'),
  etf('DIA', 'SPDR Dow Jones Industrial Average ETF', 'United States', 'Dow 30'),
  etf('IWM', 'iShares Russell 2000 ETF', 'United States', 'Russell 2000'),
  etf('VGK', 'Vanguard FTSE Europe ETF', 'Europe', 'Europe'),
  etf('EWU', 'iShares MSCI United Kingdom ETF', 'United Kingdom', 'UK'),
  etf('EWG', 'iShares MSCI Germany ETF', 'Germany', 'Germany'),
  etf('EWJ', 'iShares MSCI Japan ETF', 'Japan', 'Japan'),
  etf('INDA', 'iShares MSCI India ETF', 'India', 'India'),
  etf('FXI', 'iShares China Large-Cap ETF', 'China', 'China'),
  etf('EWZ', 'iShares MSCI Brazil ETF', 'Brazil', 'Brazil'),
  etf('EWA', 'iShares MSCI Australia ETF', 'Australia', 'Australia'),
];

export const SECTORS: Listed[] = [
  etf('XLK', 'Technology Select Sector SPDR', 'United States', 'Technology'),
  etf('XLF', 'Financial Select Sector SPDR', 'United States', 'Financials'),
  etf('XLE', 'Energy Select Sector SPDR', 'United States', 'Energy'),
  etf('XLV', 'Health Care Select Sector SPDR', 'United States', 'Health care'),
  etf('XLY', 'Consumer Discretionary SPDR', 'United States', 'Cons. discretionary'),
  etf('XLP', 'Consumer Staples SPDR', 'United States', 'Cons. staples'),
  etf('XLI', 'Industrial Select Sector SPDR', 'United States', 'Industrials'),
  etf('XLB', 'Materials Select Sector SPDR', 'United States', 'Materials'),
  etf('XLU', 'Utilities Select Sector SPDR', 'United States', 'Utilities'),
  etf('XLRE', 'Real Estate Select Sector SPDR', 'United States', 'Real estate'),
  etf('XLC', 'Communication Services SPDR', 'United States', 'Communication'),
];

export const CROSS_ASSETS: Listed[] = [
  { symbol: 'BTC/USD', name: 'Bitcoin', exchange: 'Crypto', region: 'Crypto', kind: 'crypto', short: 'Bitcoin' },
  { symbol: 'ETH/USD', name: 'Ethereum', exchange: 'Crypto', region: 'Crypto', kind: 'crypto', short: 'Ethereum' },
  { symbol: 'SOL/USD', name: 'Solana', exchange: 'Crypto', region: 'Crypto', kind: 'crypto', short: 'Solana' },
  { symbol: 'EUR/USD', name: 'Euro / US dollar', exchange: 'Forex', region: 'Forex', kind: 'fx', short: 'EUR/USD' },
  { symbol: 'USD/JPY', name: 'US dollar / Japanese yen', exchange: 'Forex', region: 'Forex', kind: 'fx', short: 'USD/JPY' },
  { symbol: 'GBP/USD', name: 'British pound / US dollar', exchange: 'Forex', region: 'Forex', kind: 'fx', short: 'GBP/USD' },
  { symbol: 'XAU/USD', name: 'Gold spot', exchange: 'Metals', region: 'Commodities', kind: 'fx', short: 'Gold' },
  { symbol: 'WTI/USD', name: 'Crude oil WTI', exchange: 'Commodities', region: 'Commodities', kind: 'fx', short: 'Oil WTI' },
];

export const EQUITIES: Listed[] = [
  equity('AAPL', 'Apple Inc.', 'NASDAQ', 'United States', 'Technology'),
  equity('MSFT', 'Microsoft Corp.', 'NASDAQ', 'United States', 'Technology'),
  equity('NVDA', 'NVIDIA Corp.', 'NASDAQ', 'United States', 'Semiconductors'),
  equity('GOOGL', 'Alphabet Inc. Class A', 'NASDAQ', 'United States', 'Communication'),
  equity('AMZN', 'Amazon.com Inc.', 'NASDAQ', 'United States', 'Cons. discretionary'),
  equity('META', 'Meta Platforms Inc.', 'NASDAQ', 'United States', 'Communication'),
  equity('TSLA', 'Tesla Inc.', 'NASDAQ', 'United States', 'Automotive'),
  equity('AMD', 'Advanced Micro Devices', 'NASDAQ', 'United States', 'Semiconductors'),
  equity('AVGO', 'Broadcom Inc.', 'NASDAQ', 'United States', 'Semiconductors'),
  equity('NFLX', 'Netflix Inc.', 'NASDAQ', 'United States', 'Communication'),
  equity('JPM', 'JPMorgan Chase & Co.', 'NYSE', 'United States', 'Financials'),
  equity('GS', 'Goldman Sachs Group', 'NYSE', 'United States', 'Financials'),
  equity('V', 'Visa Inc.', 'NYSE', 'United States', 'Financials'),
  equity('XOM', 'Exxon Mobil Corp.', 'NYSE', 'United States', 'Energy'),
  equity('JNJ', 'Johnson & Johnson', 'NYSE', 'United States', 'Health care'),
  equity('WMT', 'Walmart Inc.', 'NYSE', 'United States', 'Cons. staples'),
  equity('DIS', 'Walt Disney Co.', 'NYSE', 'United States', 'Communication'),
  equity('BA', 'Boeing Co.', 'NYSE', 'United States', 'Industrials'),
  equity('CAT', 'Caterpillar Inc.', 'NYSE', 'United States', 'Industrials'),
  equity('BRK.B', 'Berkshire Hathaway Class B', 'NYSE', 'United States', 'Financials'),
  equity('SAP.DE', 'SAP SE', 'XETRA', 'Germany', 'Technology'),
  equity('SIE.DE', 'Siemens AG', 'XETRA', 'Germany', 'Industrials'),
  equity('ALV.DE', 'Allianz SE', 'XETRA', 'Germany', 'Financials'),
  equity('MC.PA', 'LVMH', 'Euronext Paris', 'France', 'Cons. discretionary'),
  equity('OR.PA', "L'Oréal", 'Euronext Paris', 'France', 'Cons. staples'),
  equity('TTE.PA', 'TotalEnergies SE', 'Euronext Paris', 'France', 'Energy'),
  equity('AIR.PA', 'Airbus SE', 'Euronext Paris', 'France', 'Industrials'),
  equity('ASML.AS', 'ASML Holding NV', 'Euronext Amsterdam', 'Netherlands', 'Semiconductors'),
  equity('SHEL.L', 'Shell plc', 'London', 'United Kingdom', 'Energy'),
  equity('AZN.L', 'AstraZeneca plc', 'London', 'United Kingdom', 'Health care'),
  equity('HSBA.L', 'HSBC Holdings plc', 'London', 'United Kingdom', 'Financials'),
  equity('NESN.SW', 'Nestlé SA', 'SIX Swiss', 'Switzerland', 'Cons. staples'),
  equity('NOVN.SW', 'Novartis AG', 'SIX Swiss', 'Switzerland', 'Health care'),
  equity('SAN.MC', 'Banco Santander', 'BME Madrid', 'Spain', 'Financials'),
  equity('ENI.MI', 'Eni S.p.A.', 'Borsa Italiana', 'Italy', 'Energy'),
  equity('VOLV-B.ST', 'Volvo Group', 'Stockholm', 'Sweden', 'Industrials'),
  equity('DSV.CO', 'DSV A/S', 'Copenhagen', 'Denmark', 'Industrials'),
  equity('PKN.WA', 'Orlen SA', 'Warsaw', 'Poland', 'Energy'),
  equity('7203.T', 'Toyota Motor Corp.', 'Tokyo', 'Japan', 'Automotive'),
  equity('6758.T', 'Sony Group Corp.', 'Tokyo', 'Japan', 'Technology'),
  equity('9984.T', 'SoftBank Group Corp.', 'Tokyo', 'Japan', 'Technology'),
  equity('005930.KS', 'Samsung Electronics', 'Korea Exchange', 'South Korea', 'Semiconductors'),
  equity('0700.HK', 'Tencent Holdings', 'Hong Kong', 'Hong Kong', 'Communication'),
  equity('9988.HK', 'Alibaba Group', 'Hong Kong', 'Hong Kong', 'Cons. discretionary'),
  equity('600519.SS', 'Kweichow Moutai', 'Shanghai', 'China', 'Cons. staples'),
  equity('601318.SS', 'Ping An Insurance', 'Shanghai', 'China', 'Financials'),
  equity('RELIANCE.NSE', 'Reliance Industries', 'NSE India', 'India', 'Energy'),
  equity('INFY.NSE', 'Infosys Ltd.', 'NSE India', 'India', 'Technology'),
  equity('HDFCBANK.NSE', 'HDFC Bank Ltd.', 'NSE India', 'India', 'Financials'),
  equity('BHP.AX', 'BHP Group', 'ASX Sydney', 'Australia', 'Materials'),
  equity('CBA.AX', 'Commonwealth Bank', 'ASX Sydney', 'Australia', 'Financials'),
  equity('D05.SI', 'DBS Group Holdings', 'SGX Singapore', 'Singapore', 'Financials'),
  equity('PTT.BK', 'PTT PCL', 'SET Bangkok', 'Thailand', 'Energy'),
  equity('BBCA.JK', 'Bank Central Asia', 'IDX Jakarta', 'Indonesia', 'Financials'),
  equity('SHOP.TO', 'Shopify Inc.', 'TSX Toronto', 'Canada', 'Technology'),
  equity('RY.TO', 'Royal Bank of Canada', 'TSX Toronto', 'Canada', 'Financials'),
  equity('PETR4.SA', 'Petrobras PN', 'B3 São Paulo', 'Brazil', 'Energy'),
  equity('VALE3.SA', 'Vale SA', 'B3 São Paulo', 'Brazil', 'Materials'),
  equity('NPN.JSE', 'Naspers Ltd.', 'JSE Johannesburg', 'South Africa', 'Technology'),
  equity('WALMEX.MX', 'Walmart de México', 'BMV Mexico', 'Mexico', 'Cons. staples'),
];

export const DIRECTORY: Listed[] = [...EQUITIES, ...INDEX_PROXIES, ...SECTORS, ...CROSS_ASSETS];

const BY_SYMBOL = new Map(DIRECTORY.map((item) => [item.symbol.toUpperCase(), item]));

export const DEFAULT_WATCHLIST = ['AAPL', 'MSFT', 'NVDA', 'TSLA', 'SAP.DE', '7203.T', 'RELIANCE.NSE', '0700.HK'];

export const TAPE_SYMBOLS = ['SPY', 'QQQ', 'DIA', 'IWM', 'VGK', 'EWJ', 'INDA', 'FXI', 'EWZ', 'BTC/USD', 'ETH/USD', 'EUR/USD', 'XAU/USD'];

export const CORE_SYMBOLS: string[] = Array.from(
  new Set([...TAPE_SYMBOLS, ...INDEX_PROXIES.map((i) => i.symbol), ...SECTORS.map((s) => s.symbol), ...CROSS_ASSETS.map((c) => c.symbol)]),
);

export const SCREENER_UNIVERSE: string[] = [...EQUITIES.map((e) => e.symbol), ...INDEX_PROXIES.map((i) => i.symbol)];

export function lookup(symbol: string): Listed | undefined {
  return BY_SYMBOL.get(symbol.toUpperCase());
}

export function searchDirectory(query: string, limit = 8): Listed[] {
  const q = query.trim().toUpperCase();
  if (!q) return [];
  const scored = DIRECTORY.map((item) => {
    const symbol = item.symbol.toUpperCase();
    let score = -1;
    if (symbol === q) score = 100;
    else if (symbol.startsWith(q)) score = 80;
    else if (item.name.toUpperCase().startsWith(q)) score = 70;
    else if (item.name.toUpperCase().includes(q)) score = 50;
    else if (item.region.toUpperCase().includes(q) || item.exchange.toUpperCase().includes(q)) score = 30;
    return { item, score };
  }).filter((entry) => entry.score > 0);
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((entry) => entry.item);
}

const CURRENCY_BY_SUFFIX: Array<[string, string]> = [
  ['.T', 'JPY'],
  ['.KS', 'KRW'],
  ['.HK', 'HKD'],
  ['.SS', 'CNY'],
  ['.NSE', 'INR'],
  ['.AX', 'AUD'],
  ['.SI', 'SGD'],
  ['.BK', 'THB'],
  ['.JK', 'IDR'],
  ['.TO', 'CAD'],
  ['.SA', 'BRL'],
  ['.JSE', 'ZAR'],
  ['.MX', 'MXN'],
  ['.L', 'GBP'],
  ['.SW', 'CHF'],
  ['.CO', 'DKK'],
  ['.ST', 'SEK'],
  ['.PA', 'EUR'],
  ['.AS', 'EUR'],
  ['.DE', 'EUR'],
  ['.MC', 'EUR'],
  ['.MI', 'EUR'],
  ['.WA', 'PLN'],
];

/** Trading currency from the ticker suffix, used by the demo feed. */
export function currencyFor(symbol: string): string {
  const match = CURRENCY_BY_SUFFIX.find(([suffix]) => symbol.toUpperCase().endsWith(suffix));
  return match ? match[1] : 'USD';
}

export function shortName(symbol: string): string {
  const listed = lookup(symbol);
  return listed?.short ?? listed?.symbol ?? symbol;
}
