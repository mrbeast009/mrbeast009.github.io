import { useMemo, useState } from 'react';
import Chart from '../Chart';
import ForecastPanel from '../ForecastPanel';
import FundamentalsPanel from '../FundamentalsPanel';
import MoversPanel from '../MoversPanel';
import NewsPanel from '../NewsPanel';
import QuoteHeader from '../QuoteHeader';
import TechnicalsPanel from '../TechnicalsPanel';
import WatchlistTable from '../WatchlistTable';
import { useSeries } from '../../hooks/useQuotes';
import { predict } from '../../lib/predict';
import { range52 } from '../../lib/indicators';
import { CORE_SYMBOLS } from '../../lib/symbols';
import type { Interval, Quote } from '../../lib/types';

interface Props {
  symbol: string;
  quotes: Record<string, Quote>;
  errors: Record<string, string>;
  watchlist: string[];
  onSelect: (symbol: string) => void;
  onRemove: (symbol: string) => void;
  refreshMs: number;
}

const TIMEFRAMES: Array<{ id: string; interval: Interval; points: number }> = [
  { id: '1D', interval: '5min', points: 78 },
  { id: '5D', interval: '15min', points: 130 },
  { id: '1M', interval: '1day', points: 22 },
  { id: '6M', interval: '1day', points: 130 },
  { id: '1Y', interval: '1day', points: 260 },
  { id: '5Y', interval: '1week', points: 260 },
];

export default function Terminal({ symbol, quotes, errors, watchlist, onSelect, onRemove, refreshMs }: Props) {
  const [frameId, setFrameId] = useState('1Y');
  const [mode, setMode] = useState<'candles' | 'line'>('candles');
  const [overlays, setOverlays] = useState({ sma20: true, sma50: false, bands: false });
  const [horizon, setHorizon] = useState(5);

  const frame = TIMEFRAMES.find((item) => item.id === frameId) ?? TIMEFRAMES[4];
  const chartSeries = useSeries(symbol, frame.interval, frame.points, refreshMs);
  const daily = useSeries(symbol, '1day', 260, refreshMs);

  const quote = quotes[symbol] ?? null;
  const error = errors[symbol] ?? null;

  const prediction = useMemo(() => {
    if (daily.candles.length < 30) return null;
    return predict(daily.candles, horizon);
  }, [daily.candles, horizon]);

  const range = useMemo(() => range52(daily.candles), [daily.candles]);
  const showForecast = frame.interval === '1day' || frame.interval === '1week';

  return (
    <div className="stack">
      <QuoteHeader
        symbol={symbol}
        quote={quote}
        error={error}
        range={range}
        openFallback={daily.candles[daily.candles.length - 1]?.open}
      />

      <div className="grid grid--chart">
        <section className="panel chart-panel">
          <header className="panel__head">
            <div className="toolbar">
              <div className="segmented segmented--tiny" role="group" aria-label="Timeframe">
                {TIMEFRAMES.map((item) => (
                  <button
                    key={item.id}
                    className={frameId === item.id ? 'is-active' : ''}
                    onClick={() => setFrameId(item.id)}
                  >
                    {item.id}
                  </button>
                ))}
              </div>
              <div className="segmented segmented--tiny" role="group" aria-label="Chart style">
                <button className={mode === 'candles' ? 'is-active' : ''} onClick={() => setMode('candles')}>
                  Candles
                </button>
                <button className={mode === 'line' ? 'is-active' : ''} onClick={() => setMode('line')}>
                  Line
                </button>
              </div>
              <div className="toggles">
                <button
                  className={`toggle ${overlays.sma20 ? 'is-on' : ''}`}
                  onClick={() => setOverlays((value) => ({ ...value, sma20: !value.sma20 }))}
                >
                  SMA 20
                </button>
                <button
                  className={`toggle ${overlays.sma50 ? 'is-on' : ''}`}
                  onClick={() => setOverlays((value) => ({ ...value, sma50: !value.sma50 }))}
                >
                  SMA 50
                </button>
                <button
                  className={`toggle ${overlays.bands ? 'is-on' : ''}`}
                  onClick={() => setOverlays((value) => ({ ...value, bands: !value.bands }))}
                >
                  Bollinger
                </button>
              </div>
            </div>
            <span className="muted small">{chartSeries.loading ? 'Loading bars…' : `${chartSeries.candles.length} bars`}</span>
          </header>

          {chartSeries.error ? <p className="banner banner--error">{chartSeries.error}</p> : null}
          <Chart
            candles={chartSeries.candles}
            currency={quote?.currency ?? 'USD'}
            mode={mode}
            overlays={overlays}
            forecast={showForecast ? prediction?.path ?? [] : []}
          />
        </section>

        <ForecastPanel
          prediction={prediction}
          horizon={horizon}
          onHorizon={setHorizon}
          currency={quote?.currency ?? 'USD'}
          loading={daily.loading}
        />
      </div>

      <div className="grid grid--two">
        <TechnicalsPanel candles={daily.candles} quote={quote} />
        <MoversPanel symbols={[...CORE_SYMBOLS, ...watchlist]} quotes={quotes} onSelect={onSelect} />
      </div>

      <div className="grid grid--two">
        <FundamentalsPanel symbol={symbol} />
        <NewsPanel symbol={symbol} />
      </div>

      <WatchlistTable
        symbols={watchlist}
        quotes={quotes}
        selected={symbol}
        onSelect={onSelect}
        onRemove={onRemove}
      />
    </div>
  );
}
