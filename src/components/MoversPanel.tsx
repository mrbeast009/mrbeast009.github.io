import { useMemo, useState } from 'react';
import type { Quote } from '../lib/types';
import { lookup } from '../lib/symbols';
import { money, pct } from '../lib/format';

interface Props {
  symbols: string[];
  quotes: Record<string, Quote>;
  onSelect: (symbol: string) => void;
}

export default function MoversPanel({ symbols, quotes, onSelect }: Props) {
  const [tab, setTab] = useState<'gainers' | 'losers'>('gainers');
  const rows = useMemo(() => {
    const withQuotes = symbols
      .map((symbol) => quotes[symbol])
      .filter((quote): quote is Quote => Boolean(quote && Number.isFinite(quote.percentChange)));
    withQuotes.sort((a, b) => (tab === 'gainers' ? b.percentChange - a.percentChange : a.percentChange - b.percentChange));
    return withQuotes.slice(0, 8);
  }, [symbols, quotes, tab]);

  return (
    <section className="panel">
      <header className="panel__head">
        <h2>Movers</h2>
        <div className="segmented segmented--tiny">
          <button className={tab === 'gainers' ? 'is-active' : ''} onClick={() => setTab('gainers')}>
            Gainers
          </button>
          <button className={tab === 'losers' ? 'is-active' : ''} onClick={() => setTab('losers')}>
            Losers
          </button>
        </div>
      </header>
      <ul className="movers">
        {rows.map((quote) => (
          <li key={quote.symbol}>
            <button className="movers__row" onClick={() => onSelect(quote.symbol)}>
              <span className="movers__id">
                <b>{quote.symbol}</b>
                <span>{lookup(quote.symbol)?.name ?? quote.exchange}</span>
              </span>
              <span className="movers__numbers">
                <b>{money(quote.price, quote.currency)}</b>
                <span className={quote.percentChange >= 0 ? 'up' : 'down'}>{pct(quote.percentChange)}</span>
              </span>
            </button>
          </li>
        ))}
        {!rows.length ? <li className="muted small">Waiting for quotes…</li> : null}
      </ul>
    </section>
  );
}
