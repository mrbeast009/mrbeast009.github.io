import type { Candle, Quote } from '../lib/types';
import { atr, changeOver, dailyVolatility, macd, range52, rsi, sma } from '../lib/indicators';
import { money, pct } from '../lib/format';

interface Props {
  candles: Candle[];
  quote: Quote | null;
}

function verdict(value: number, bull: number, bear: number): 'up' | 'down' | 'flat' {
  if (!Number.isFinite(value)) return 'flat';
  if (value >= bull) return 'up';
  if (value <= bear) return 'down';
  return 'flat';
}

export default function TechnicalsPanel({ candles, quote }: Props) {
  const closes = candles.map((candle) => candle.close);
  const currency = quote?.currency ?? 'USD';
  const rsiValue = rsi(closes, 14);
  const macdValue = macd(closes);
  const sma20 = sma(closes, 20);
  const sma50 = sma(closes, 50);
  const sma200 = sma(closes, 200);
  const atrValue = atr(candles, 14);
  const vol = dailyVolatility(closes) * 100;
  const range = range52(candles);
  const performance = [
    { label: '5 days', value: changeOver(candles, 5) },
    { label: '1 month', value: changeOver(candles, 21) },
    { label: '3 months', value: changeOver(candles, 63) },
    { label: '1 year', value: changeOver(candles, 252) },
  ];

  const last = closes[closes.length - 1];
  const rsiState = rsiValue >= 70 ? 'Overbought' : rsiValue <= 30 ? 'Oversold' : 'Neutral';

  return (
    <section className="panel">
      <header className="panel__head">
        <h2>Technicals</h2>
        <span className="muted small">Daily bars</span>
      </header>

      <dl className="tech-grid">
        <div className="tech">
          <dt>RSI (14)</dt>
          <dd className={rsiValue >= 70 ? 'down' : rsiValue <= 30 ? 'up' : ''}>{Number.isFinite(rsiValue) ? rsiValue.toFixed(1) : '—'}</dd>
          <span className="tech__note">{rsiState}</span>
        </div>
        <div className="tech">
          <dt>MACD</dt>
          <dd className={verdict(macdValue.histogram, 0.001, -0.001)}>{Number.isFinite(macdValue.histogram) ? macdValue.histogram.toFixed(2) : '—'}</dd>
          <span className="tech__note">{macdValue.histogram >= 0 ? 'Bullish cross' : 'Bearish cross'}</span>
        </div>
        <div className="tech">
          <dt>SMA 20</dt>
          <dd className={last >= sma20 ? 'up' : 'down'}>{Number.isFinite(sma20) ? money(sma20, currency) : '—'}</dd>
          <span className="tech__note">{last >= sma20 ? 'Price above' : 'Price below'}</span>
        </div>
        <div className="tech">
          <dt>SMA 50</dt>
          <dd className={last >= sma50 ? 'up' : 'down'}>{Number.isFinite(sma50) ? money(sma50, currency) : '—'}</dd>
          <span className="tech__note">{Number.isFinite(sma50) ? (sma20 >= sma50 ? 'Golden slope' : 'Death slope') : 'n/a'}</span>
        </div>
        <div className="tech">
          <dt>SMA 200</dt>
          <dd className={last >= sma200 ? 'up' : 'down'}>{Number.isFinite(sma200) ? money(sma200, currency) : '—'}</dd>
          <span className="tech__note">{Number.isFinite(sma200) ? 'Long trend' : 'Not enough history'}</span>
        </div>
        <div className="tech">
          <dt>ATR (14)</dt>
          <dd>{Number.isFinite(atrValue) ? money(atrValue, currency) : '—'}</dd>
          <span className="tech__note">{atrValue && last ? `${((atrValue / last) * 100).toFixed(2)}% of price` : 'n/a'}</span>
        </div>
        <div className="tech">
          <dt>Daily vol</dt>
          <dd>{vol.toFixed(2)}%</dd>
          <span className="tech__note">60-session average</span>
        </div>
        <div className="tech">
          <dt>52w position</dt>
          <dd>{range.position.toFixed(0)}%</dd>
          <span className="tech__note">of 52-week range</span>
        </div>
      </dl>

      <div className="perf">
        {performance.map((item) => (
          <div key={item.label} className="perf__item">
            <span className="label">{item.label}</span>
            <b className={item.value > 0 ? 'up' : item.value < 0 ? 'down' : 'flat'}>{pct(item.value)}</b>
          </div>
        ))}
      </div>
    </section>
  );
}
