import type { Quote } from '../lib/types';
import { lookup } from '../lib/symbols';
import { money, pct } from '../lib/format';

interface Props {
  symbols: string[];
  quotes: Record<string, Quote>;
  selected: string;
  onSelect: (symbol: string) => void;
  onRemove: (symbol: string) => void;
}

export default function WatchlistTable({ symbols, quotes, selected, onSelect, onRemove }: Props) {
  return (
    <section className="panel panel--table">
      <header className="panel__head">
        <h2>Watchlist</h2>
        <span className="muted small">{symbols.length} symbols</span>
      </header>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Symbol</th>
              <th scope="col" className="num">Last</th>
              <th scope="col" className="num">Change</th>
              <th scope="col" className="num">Chg %</th>
              <th scope="col" className="num">Volume</th>
              <th scope="col">Day range</th>
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {symbols.map((symbol) => {
              const quote = quotes[symbol];
              const listed = lookup(symbol);
              const change = quote?.percentChange ?? 0;
              const position =
                quote && quote.high > quote.low
                  ? Math.min(100, Math.max(0, ((quote.price - quote.low) / (quote.high - quote.low)) * 100))
                  : 50;
              return (
                <tr
                  key={symbol}
                  className={selected === symbol ? 'is-active' : ''}
                  onClick={() => onSelect(symbol)}
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') onSelect(symbol);
                  }}
                >
                  <td>
                    <div className="table__symbol">{symbol}</div>
                    <div className="table__sub">{listed?.exchange ?? quote?.exchange ?? '—'}</div>
                  </td>
                  <td className="num">{quote ? money(quote.price, quote.currency) : '—'}</td>
                  <td className={`num ${change >= 0 ? 'up' : 'down'}`}>{quote ? quote.change.toFixed(2) : '—'}</td>
                  <td className={`num ${change >= 0 ? 'up' : 'down'}`}>{quote ? pct(change) : '—'}</td>
                  <td className="num muted">{quote ? new Intl.NumberFormat('en-US', { notation: 'compact' }).format(quote.volume) : '—'}</td>
                  <td>
                    <span className="table__range">
                      <span className="table__range-fill" style={{ width: `${position}%` }} />
                    </span>
                  </td>
                  <td>
                    <button
                      className="icon-button"
                      aria-label={`Remove ${symbol}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        onRemove(symbol);
                      }}
                    >
                      ×
                    </button>
                  </td>
                </tr>
              );
            })}
            {!symbols.length ? (
              <tr>
                <td colSpan={7} className="muted">
                  No symbols yet. Use the search box to add one.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
