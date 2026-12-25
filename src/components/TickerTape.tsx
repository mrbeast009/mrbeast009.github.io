import type { Quote } from '../lib/types';
import { shortName } from '../lib/symbols';
import { money, pct } from '../lib/format';

interface Props {
  symbols: string[];
  quotes: Record<string, Quote>;
  onSelect: (symbol: string) => void;
}

export default function TickerTape({ symbols, quotes, onSelect }: Props) {
  const items = symbols.map((symbol) => ({ symbol, quote: quotes[symbol] }));
  const row = (copy: string) => (
    <div className="tape__group" aria-hidden={copy === 'b'}>
      {items.map(({ symbol, quote }) => {
        const change = quote?.percentChange ?? 0;
        return (
          <button key={`${copy}-${symbol}`} className="tape__item" onClick={() => onSelect(symbol)} tabIndex={copy === 'b' ? -1 : 0}>
            <span className="tape__symbol">{shortName(symbol)}</span>
            <span className="tape__price">{quote ? money(quote.price, quote.currency, quote.price < 10 ? 4 : 2) : '—'}</span>
            <span className={`tape__change ${change >= 0 ? 'up' : 'down'}`}>{quote ? pct(change) : '—'}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="tape">
      <div className="tape__track">
        {row('a')}
        {row('b')}
      </div>
    </div>
  );
}
