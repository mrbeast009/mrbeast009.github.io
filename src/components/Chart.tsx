import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { Candle } from '../lib/types';
import type { ForecastPoint } from '../lib/predict';
import { smaSeries, stdev } from '../lib/indicators';
import { candleTime, compact, money, pct } from '../lib/format';

interface Props {
  candles: Candle[];
  currency: string;
  mode: 'candles' | 'line';
  overlays: { sma20: boolean; sma50: boolean; bands: boolean };
  forecast: ForecastPoint[];
  height?: number;
}

const PAD = { top: 14, right: 68, bottom: 22, left: 8 };

function useWidth() {
  const [width, setWidth] = useState(0);
  const cleanup = useRef<(() => void) | null>(null);
  const ref = useCallback((element: HTMLDivElement | null) => {
    cleanup.current?.();
    cleanup.current = null;
    if (!element) return;
    const measure = () => {
      const next = element.getBoundingClientRect().width;
      if (next > 0) setWidth(Math.round(next));
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(element);
    window.addEventListener('resize', measure);
    cleanup.current = () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
  return { ref, width };
}

export default function Chart({ candles, currency, mode, overlays, forecast, height = 430 }: Props) {
  const { ref, width: measured } = useWidth();
  const width = Math.max(320, measured);
  const [hover, setHover] = useState<number | null>(null);

  if (candles.length < 2) {
    return (
      <div className="chart chart--empty" style={{ height }} ref={ref}>
        <span>No price history for this timeframe.</span>
      </div>
    );
  }

  const volumeHeight = 62;
  const priceH = height - PAD.top - PAD.bottom - volumeHeight - 14;
  const plotW = width - PAD.left - PAD.right;
  const total = candles.length + forecast.length;
  const step = plotW / Math.max(1, total - 1);
  const xAt = (index: number) => PAD.left + index * step;

  const closes = candles.map((candle) => candle.close);
  const sma20 = overlays.sma20 ? smaSeries(closes, 20) : [];
  const sma50 = overlays.sma50 ? smaSeries(closes, 50) : [];
  const bands = overlays.bands
    ? closes.map((_, index) => {
        if (index < 19) return { upper: NaN, lower: NaN };
        const window = closes.slice(index - 19, index + 1);
        const mean = window.reduce((a, b) => a + b, 0) / window.length;
        const sd = stdev(window);
        return { upper: mean + 2 * sd, lower: mean - 2 * sd };
      })
    : [];

  const domainValues: number[] = [
    ...candles.map((candle) => candle.high),
    ...candles.map((candle) => candle.low),
    ...forecast.flatMap((point) => [point.high, point.low]),
    ...bands.flatMap((band) => [band.upper, band.lower]).filter(Number.isFinite),
    ...sma20.filter(Number.isFinite),
    ...sma50.filter(Number.isFinite),
  ];
  let min = Math.min(...domainValues);
  let max = Math.max(...domainValues);
  const spread = max - min || Math.abs(max) * 0.02 || 1;
  min -= spread * 0.06;
  max += spread * 0.06;

  const y = (value: number) => PAD.top + (1 - (value - min) / (max - min)) * priceH;
  const priceBase = PAD.top + priceH;
  const volumeBase = height - PAD.bottom;
  const volumeTop = volumeBase - volumeHeight;
  const volumeMax = Math.max(...candles.map((candle) => candle.volume), 1);
  const candleWidth = Math.max(1, step * 0.62);

  const linePath = (values: number[]): string => {
    let path = '';
    let started = false;
    values.forEach((value, index) => {
      if (!Number.isFinite(value)) {
        started = false;
        return;
      }
      path += `${started ? 'L' : 'M'}${xAt(index).toFixed(1)},${y(value).toFixed(1)}`;
      started = true;
    });
    return path;
  };

  const closePath = linePath(closes);
  const areaPath = `${closePath} L${xAt(candles.length - 1).toFixed(1)},${priceBase} L${xAt(0).toFixed(1)},${priceBase} Z`;
  const upDay = closes[closes.length - 1] >= closes[0];

  const forecastPath = forecast.length
    ? [
        `M${xAt(candles.length - 1).toFixed(1)},${y(closes[closes.length - 1]).toFixed(1)}`,
        ...forecast.map((point, index) => `L${xAt(candles.length + index).toFixed(1)},${y(point.price).toFixed(1)}`),
      ].join(' ')
    : '';

  const bandPath = forecast.length
    ? [
        ...forecast.map((point, index) => `${index === 0 ? 'M' : 'L'}${xAt(candles.length + index).toFixed(1)},${y(point.high).toFixed(1)}`),
        ...[...forecast]
          .reverse()
          .map((point, index) => `L${xAt(candles.length + forecast.length - 1 - index).toFixed(1)},${y(point.low).toFixed(1)}`),
      ].join(' ') + ' Z'
    : '';

  const firstTime = new Date(candles[0].time.includes('T') ? candles[0].time : `${candles[0].time}T00:00:00`).getTime();
  const lastTime = new Date(candles[candles.length - 1].time.includes('T') ? candles[candles.length - 1].time : `${candles[candles.length - 1].time}T00:00:00`).getTime();
  const longSpan = lastTime - firstTime > 320 * 24 * 3600 * 1000;
  const axisLabel = (iso: string) => {
    if (!longSpan) return candleTime(iso);
    const date = new Date(iso.includes('T') ? iso : `${iso}T00:00:00`);
    if (Number.isNaN(date.getTime())) return iso;
    return `${date.toLocaleDateString('en-GB', { month: 'short' })} ${String(date.getFullYear()).slice(2)}`;
  };

  const gridValues = Array.from({ length: 5 }, (_, index) => min + ((max - min) / 4) * index);
  const tickCount = Math.min(6, candles.length);
  const tickIndexes = Array.from({ length: tickCount }, (_, index) =>
    Math.round(((candles.length - 1) / Math.max(1, tickCount - 1)) * index),
  );

  const handleMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const relative = ((event.clientX - rect.left) / rect.width) * width;
    const index = Math.round((relative - PAD.left) / step);
    if (index < 0 || index >= candles.length) {
      setHover(null);
      return;
    }
    setHover(index);
  };

  const hovered = hover !== null ? candles[hover] : null;
  const previous = hover !== null && hover > 0 ? candles[hover - 1].close : hovered?.open ?? 0;
  const hoverChange = hovered ? (hovered.close / previous - 1) * 100 : 0;
  const tooltipX = hover !== null ? xAt(hover) : 0;
  const flip = tooltipX > width - 210;

  return (
    <div className="chart" ref={ref}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={height}
        role="img"
        aria-label="Price chart with volume and forecast"
        onPointerMove={handleMove}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="charArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={upDay ? 'var(--up)' : 'var(--down)'} stopOpacity="0.26" />
            <stop offset="100%" stopColor={upDay ? 'var(--up)' : 'var(--down)'} stopOpacity="0" />
          </linearGradient>
        </defs>

        {gridValues.map((value) => (
          <g key={value}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(value)} y2={y(value)} className="chart__grid" />
            <text x={width - PAD.right + 7} y={y(value) + 3.5} className="chart__axis">
              {money(value, currency)}
            </text>
          </g>
        ))}

        <line x1={PAD.left} x2={width - PAD.right} y1={priceBase} y2={priceBase} className="chart__divider" />
        <text x={PAD.left} y={volumeTop - 4} className="chart__axis chart__axis--label">
          VOLUME
        </text>

        {candles.map((candle, index) => {
          const rising = candle.close >= candle.open;
          const bodyTop = y(Math.max(candle.open, candle.close));
          const bodyBottom = y(Math.min(candle.open, candle.close));
          const barHeight = (candle.volume / volumeMax) * (volumeHeight - 8);
          return (
            <g key={`${candle.time}-${index}`}>
              <rect
                x={xAt(index) - candleWidth / 2}
                y={volumeBase - barHeight}
                width={candleWidth}
                height={Math.max(1, barHeight)}
                className={`chart__vol ${rising ? 'is-up' : 'is-down'}`}
              />
              {mode === 'candles' ? (
                <>
                  <line
                    x1={xAt(index)}
                    x2={xAt(index)}
                    y1={y(candle.high)}
                    y2={y(candle.low)}
                    className={`chart__wick ${rising ? 'is-up' : 'is-down'}`}
                  />
                  <rect
                    x={xAt(index) - candleWidth / 2}
                    y={bodyTop}
                    width={candleWidth}
                    height={Math.max(1, bodyBottom - bodyTop)}
                    className={`chart__body ${rising ? 'is-up' : 'is-down'}`}
                  />
                </>
              ) : null}
            </g>
          );
        })}

        {mode === 'line' ? (
          <>
            <path d={areaPath} fill="url(#charArea)" />
            <path d={closePath} className={upDay ? 'chart__line chart__line--up' : 'chart__line chart__line--down'} />
          </>
        ) : null}

        {bands.length ? <path d={linePath(bands.map((band) => band.upper))} className="chart__boll" /> : null}
        {bands.length ? <path d={linePath(bands.map((band) => band.lower))} className="chart__boll" /> : null}
        {sma20.length ? <path d={linePath(sma20)} className="chart__sma chart__sma--20" /> : null}
        {sma50.length ? <path d={linePath(sma50)} className="chart__sma chart__sma--50" /> : null}

        {bandPath ? <path d={bandPath} className="chart__band" /> : null}
        {forecastPath ? <path d={forecastPath} className="chart__forecast" /> : null}
        {forecast.length ? (
          <line x1={xAt(candles.length - 1)} x2={xAt(candles.length - 1)} y1={PAD.top} y2={volumeBase} className="chart__now" />
        ) : null}

        {tickIndexes.map((index, position) => (
          <text
            key={`${index}-${position}`}
            x={position === 0 ? PAD.left : xAt(index)}
            y={height - 5}
            textAnchor={position === 0 ? 'start' : position === tickIndexes.length - 1 ? 'end' : 'middle'}
            className="chart__axis chart__axis--x"
          >
            {axisLabel(candles[index].time)}
          </text>
        ))}

        {hovered ? (
          <>
            <line x1={xAt(hover as number)} x2={xAt(hover as number)} y1={PAD.top} y2={volumeBase} className="chart__crosshair" />
            <circle cx={xAt(hover as number)} cy={y(hovered.close)} r={3.5} className="chart__dot" />
          </>
        ) : null}
      </svg>

      {hovered ? (
        <div className="chart__tooltip" style={{ left: flip ? tooltipX - 190 : tooltipX + 14, top: 16 }}>
          <div className="chart__tooltip-date">{longSpan ? axisLabel(hovered.time) : candleTime(hovered.time)}</div>
          <div className="chart__tooltip-row">
            <span>Open</span>
            <b>{money(hovered.open, currency)}</b>
          </div>
          <div className="chart__tooltip-row">
            <span>High</span>
            <b>{money(hovered.high, currency)}</b>
          </div>
          <div className="chart__tooltip-row">
            <span>Low</span>
            <b>{money(hovered.low, currency)}</b>
          </div>
          <div className="chart__tooltip-row">
            <span>Close</span>
            <b>{money(hovered.close, currency)}</b>
          </div>
          <div className="chart__tooltip-row">
            <span>Volume</span>
            <b>{compact(hovered.volume)}</b>
          </div>
          <div className={`chart__tooltip-row ${hoverChange >= 0 ? 'up' : 'down'}`}>
            <span>Change</span>
            <b>{pct(hoverChange)}</b>
          </div>
        </div>
      ) : null}
    </div>
  );
}
