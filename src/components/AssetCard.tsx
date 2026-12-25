import type { Listed, Quote } from '../lib/types';
import { money, pct } from '../lib/format';

interface Props {
  items: Listed[];
  quotes: Record<string, Quote>;
  onSelect: (symbol: string) => void;
  columns?: number;
}

export default function AssetCards({ items, quotes, onSelect, columns = 4 }: Props) {
  return (
    <div className="asset-grid" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${columns === 4 ? 220 : 180}px, 1fr))` }}>
      {items.map((item) => {
        const quote = quotes[item.symbol];
        const change = quote?.percentChange ?? 0;
        const position =
          quote && quote.high > quote.low
            ? Math.min(100, Math.max(0, ((quote.price - quote.low) / (quote.high - quote.low)) * 100))
            : 50;
        return (
          <button key={item.symbol} className="asset" onClick={() => onSelect(item.symbol)}>
            <span className="asset__name">{item.short ?? item.name}</span>
            <span className="asset__symbol">{item.symbol} · {item.exchange}</span>
            <span className="asset__price">{quote ? money(quote.price, quote.currency, quote.price < 10 ? 4 : 2) : '—'}</span>
            <span className={`asset__change ${change >= 0 ? 'up' : 'down'}`}>
              {quote ? `${quote.change > 0 ? '+' : ''}${quote.change.toFixed(quote.price < 10 ? 4 : 2)} (${pct(change)})` : '—'}
            </span>
            <span className="asset__range">
              <span className="asset__range-fill" style={{ width: `${position}%` }} />
            </span>
          </button>
        );
      })}
    </div>
  );
}
