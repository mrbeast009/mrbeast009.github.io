import type { Quote } from '../lib/types';
import { lookup } from '../lib/symbols';
import { clockTime, compact, money, pct, signed } from '../lib/format';

interface Props {
  symbol: string;
  quote: Quote | null;
  error: string | null;
  range?: { high: number; low: number; position: number };
  openFallback?: number;
}

export default function QuoteHeader({ symbol, quote, error, range, openFallback }: Props) {
  const listed = lookup(symbol);
  const change = quote?.change ?? 0;
  const dir = change > 0 ? 'up' : change < 0 ? 'down' : 'flat';
  const openPrice = quote?.open || openFallback || 0;
  const dayPosition =
    quote && quote.high > quote.low ? Math.min(100, Math.max(0, ((quote.price - quote.low) / (quote.high - quote.low)) * 100)) : 50;

  return (
    <section className="quote">
      <div className="quote__top">
        <div className="quote__identity">
          <div className="quote__symbol">
            <h1>{symbol}</h1>
            <span className={`pill pill--${quote?.source === 'live' ? 'live' : 'demo'}`}>
              {quote?.source === 'live' ? 'Live' : 'Demo'}
            </span>
            <span className={`pill pill--${quote?.marketOpen ? 'open' : 'closed'}`}>
              {quote?.marketOpen ? 'Open' : 'Closed'}
            </span>
            {listed?.sector ? <span className="pill">{listed.sector}</span> : null}
          </div>
          <p className="quote__name">
            {quote?.name ?? listed?.name ?? 'Unknown asset'}
            <span className="muted"> · {quote?.exchange || listed?.exchange || '—'}</span>
            {listed?.region ? <span className="muted"> · {listed.region}</span> : null}
          </p>
        </div>
        <div className="quote__price-block">
          <div className={`quote__price ${dir}`}>{quote ? money(quote.price, quote.currency) : '—'}</div>
          <div className={`quote__delta ${dir}`}>
            {quote ? (
              <>
                {signed(quote.change, quote.currency)} <span>({pct(quote.percentChange)})</span>
              </>
            ) : (
              '—'
            )}
          </div>
        </div>
      </div>

      {error ? <p className="banner banner--error">{error}</p> : null}

      <dl className="quote__stats">
        <div>
          <dt>Open</dt>
          <dd>{quote && openPrice ? money(openPrice, quote.currency) : '—'}</dd>
        </div>
        <div>
          <dt>Previous close</dt>
          <dd>{quote ? money(quote.previousClose, quote.currency) : '—'}</dd>
        </div>
        <div>
          <dt>Day high</dt>
          <dd>{quote ? money(quote.high, quote.currency) : '—'}</dd>
        </div>
        <div>
          <dt>Day low</dt>
          <dd>{quote ? money(quote.low, quote.currency) : '—'}</dd>
        </div>
        <div>
          <dt>Volume</dt>
          <dd>{quote ? compact(quote.volume) : '—'}</dd>
        </div>
        <div>
          <dt>52w high</dt>
          <dd>{range && Number.isFinite(range.high) ? money(range.high, quote?.currency ?? 'USD') : '—'}</dd>
        </div>
        <div>
          <dt>52w low</dt>
          <dd>{range && Number.isFinite(range.low) ? money(range.low, quote?.currency ?? 'USD') : '—'}</dd>
        </div>
        <div>
          <dt>Updated</dt>
          <dd>{quote ? clockTime(quote.updatedAt) : '—'}</dd>
        </div>
      </dl>

      <div className="quote__ranges">
        <div className="range">
          <div className="range__labels">
            <span>Day range</span>
            <span>{quote ? money(quote.low, quote.currency) : ''} – {quote ? money(quote.high, quote.currency) : ''}</span>
          </div>
          <div className="range__track">
            <span className="range__marker" style={{ left: `${dayPosition}%` }} />
          </div>
        </div>
        <div className="range">
          <div className="range__labels">
            <span>52-week range</span>
            <span>
              {range && Number.isFinite(range.low) ? money(range.low, quote?.currency ?? 'USD') : '—'} –{' '}
              {range && Number.isFinite(range.high) ? money(range.high, quote?.currency ?? 'USD') : '—'}
            </span>
          </div>
          <div className="range__track">
            <span className="range__marker" style={{ left: `${range?.position ?? 50}%` }} />
          </div>
        </div>
      </div>
    </section>
  );
}
