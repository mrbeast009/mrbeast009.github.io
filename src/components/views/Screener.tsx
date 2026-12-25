import { useMemo, useState } from 'react';
import { lookup } from '../../lib/symbols';
import { compact, money, pct } from '../../lib/format';
import type { Quote } from '../../lib/types';

interface Props {
  symbols: string[];
  quotes: Record<string, Quote>;
  errors: Record<string, string>;
  onSelect: (symbol: string) => void;
  onAdd: (symbol: string) => void;
  watchlist: string[];
}

type SortKey = 'percentChange' | 'price' | 'volume' | 'range' | 'symbol';

interface Row {
  symbol: string;
  quote: Quote;
  name: string;
  region: string;
  sector: string;
  exchange: string;
  position: number;
}

export default function Screener({ symbols, quotes, errors, onSelect, onAdd, watchlist }: Props) {
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState('All');
  const [sort, setSort] = useState<SortKey>('percentChange');
  const [ascending, setAscending] = useState(false);

  const regions = useMemo(() => {
    const set = new Set<string>();
    symbols.forEach((symbol) => {
      const listed = lookup(symbol);
      if (listed) set.add(listed.region);
    });
    return ['All', ...[...set].sort()];
  }, [symbols]);

  const rows = useMemo<Row[]>(() => {
    const mapped: Row[] = [];
    symbols.forEach((symbol) => {
      const quote = quotes[symbol];
      if (!quote) return;
      const listed = lookup(symbol);
      const rowRegion = listed?.region ?? 'Other';
      if (region !== 'All' && rowRegion !== region) return;
      const text = `${symbol} ${listed?.name ?? quote.name} ${rowRegion}`.toUpperCase();
      if (query && !text.includes(query.toUpperCase())) return;
      const position =
        quote.high > quote.low ? Math.min(100, Math.max(0, ((quote.price - quote.low) / (quote.high - quote.low)) * 100)) : 50;
      mapped.push({
        symbol,
        quote,
        name: listed?.name ?? quote.name,
        region: rowRegion,
        sector: listed?.sector ?? '—',
        exchange: listed?.exchange ?? quote.exchange,
        position,
      });
    });
    mapped.sort((a, b) => {
      let result = 0;
      if (sort === 'symbol') result = a.symbol.localeCompare(b.symbol);
      else if (sort === 'range') result = a.position - b.position;
      else result = (a.quote[sort] as number) - (b.quote[sort] as number);
      return ascending ? result : -result;
    });
    return mapped;
  }, [symbols, quotes, query, region, sort, ascending]);

  const toggleSort = (key: SortKey) => {
    if (sort === key) setAscending((value) => !value);
    else {
      setSort(key);
      setAscending(key === 'symbol');
    }
  };

  const arrow = (key: SortKey) => (sort === key ? (ascending ? ' ▲' : ' ▼') : '');
  const loadError = Object.values(errors).find((message) => message && message !== 'Quote not available');

  return (
    <div className="stack">
      <section className="panel">
        <header className="panel__head">
          <div>
            <h2>Screener</h2>
            <p className="panel__sub">{rows.length} of {symbols.length} symbols match the filters</p>
          </div>
          <span className="muted small">Sort any column</span>
        </header>

        <div className="filters">
          <label className="filters__field filters__field--grow">
            <span>Search</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Symbol, company or region"
              spellCheck={false}
            />
          </label>
          <label className="filters__field">
            <span>Region</span>
            <select value={region} onChange={(event) => setRegion(event.target.value)}>
              {regions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="filters__field">
            <span>Sort</span>
            <select
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as SortKey);
              }}
            >
              <option value="percentChange">Change %</option>
              <option value="price">Last price</option>
              <option value="volume">Volume</option>
              <option value="range">Day range position</option>
              <option value="symbol">Symbol</option>
            </select>
          </label>
          <button className="button" onClick={() => setAscending((value) => !value)}>
            {ascending ? 'Ascending' : 'Descending'}
          </button>
        </div>

        {loadError ? <p className="banner banner--error">{loadError}</p> : null}

        <div className="table-wrap table-wrap--tall">
          <table className="table">
            <thead>
              <tr>
                <th scope="col" onClick={() => toggleSort('symbol')}>Symbol{arrow('symbol')}</th>
                <th scope="col">Region</th>
                <th scope="col">Sector</th>
                <th scope="col" className="num" onClick={() => toggleSort('price')}>Last{arrow('price')}</th>
                <th scope="col" className="num" onClick={() => toggleSort('percentChange')}>Chg %{arrow('percentChange')}</th>
                <th scope="col" className="num" onClick={() => toggleSort('volume')}>Volume{arrow('volume')}</th>
                <th scope="col" onClick={() => toggleSort('range')}>Day range{arrow('range')}</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.symbol} onClick={() => onSelect(row.symbol)} tabIndex={0} onKeyDown={(event) => event.key === 'Enter' && onSelect(row.symbol)}>
                  <td>
                    <div className="table__symbol">{row.symbol}</div>
                    <div className="table__sub">{row.name}</div>
                  </td>
                  <td className="muted">{row.region}</td>
                  <td className="muted">{row.sector}</td>
                  <td className="num">{money(row.quote.price, row.quote.currency, row.quote.price < 10 ? 4 : 2)}</td>
                  <td className={`num ${row.quote.percentChange >= 0 ? 'up' : 'down'}`}>{pct(row.quote.percentChange)}</td>
                  <td className="num muted">{compact(row.quote.volume)}</td>
                  <td>
                    <span className="table__range">
                      <span className="table__range-fill" style={{ width: `${row.position}%` }} />
                    </span>
                  </td>
                  <td>
                    <button
                      className="icon-button icon-button--text"
                      onClick={(event) => {
                        event.stopPropagation();
                        onAdd(row.symbol);
                      }}
                      title={`Add ${row.symbol} to the watchlist`}
                    >
                      {watchlist.includes(row.symbol) ? 'Added' : '+ Watch'}
                    </button>
                  </td>
                </tr>
              ))}
              {!rows.length ? (
                <tr>
                  <td colSpan={8} className="muted">No symbol matches. Change the filters.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
