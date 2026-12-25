import { useMemo, useState } from 'react';
import { searchDirectory } from '../lib/symbols';
import type { Listed } from '../lib/types';

interface Props {
  onAdd: (symbol: string) => void;
  existing: string[];
}

export default function SearchBar({ onAdd, existing }: Props) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const results = useMemo(() => searchDirectory(query), [query]);

  const submit = (symbol: string) => {
    const clean = symbol.trim().toUpperCase();
    if (!clean) return;
    onAdd(clean);
    setQuery('');
    setOpen(false);
  };

  return (
    <div className="search">
      <div className="search__field">
        <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M16.5 16.5 L21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 140)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') submit(results[0]?.symbol ?? query);
            if (event.key === 'Escape') setOpen(false);
          }}
          placeholder="Search symbols: AAPL, SAP.DE, 7203.T, BTC/USD…"
          aria-label="Search symbols"
          spellCheck={false}
        />
        {query ? (
          <button className="search__clear" onClick={() => setQuery('')} aria-label="Clear search">
            ×
          </button>
        ) : null}
      </div>

      {open && query.trim() ? (
        <div className="search__results">
          {results.map((item: Listed) => (
            <button
              key={item.symbol}
              className="search__result"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => submit(item.symbol)}
            >
              <span className="search__symbol">{item.symbol}</span>
              <span className="search__name">{item.name}</span>
              <span className="search__exchange">{item.exchange}</span>
              {existing.includes(item.symbol) ? <span className="search__tag">added</span> : null}
            </button>
          ))}
          {!results.length ? (
            <button className="search__result" onMouseDown={(event) => event.preventDefault()} onClick={() => submit(query)}>
              <span className="search__symbol">{query.toUpperCase()}</span>
              <span className="search__name">Load this ticker from the feed</span>
              <span className="search__exchange">Enter</span>
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
