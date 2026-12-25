import type { Listed, Quote } from '../lib/types';
import { money, pct } from '../lib/format';

interface Props {
  items: Listed[];
  quotes: Record<string, Quote>;
  onSelect: (symbol: string) => void;
  title: string;
  subtitle?: string;
}

function shade(change: number): string {
  const strength = Math.min(1, Math.abs(change) / 2.5);
  if (Math.abs(change) < 0.02) return 'rgba(128, 148, 171, 0.16)';
  return change > 0
    ? `rgba(46, 214, 160, ${0.1 + strength * 0.45})`
    : `rgba(255, 107, 120, ${0.1 + strength * 0.45})`;
}

export default function Heatmap({ items, quotes, onSelect, title, subtitle }: Props) {
  return (
    <section className="panel">
      <header className="panel__head">
        <h2>{title}</h2>
        {subtitle ? <span className="muted small">{subtitle}</span> : null}
      </header>
      <div className="heatmap">
        {items.map((item) => {
          const quote = quotes[item.symbol];
          const change = quote?.percentChange ?? 0;
          return (
            <button
              key={item.symbol}
              className="heatmap__cell"
              style={{ background: shade(change) }}
              onClick={() => onSelect(item.symbol)}
            >
              <span className="heatmap__name">{item.short ?? item.name}</span>
              <span className="heatmap__change">{quote ? pct(change) : '—'}</span>
              <span className="heatmap__meta">
                {item.symbol} · {quote ? money(quote.price, quote.currency) : '—'}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
