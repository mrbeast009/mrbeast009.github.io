import { useEffect, useMemo, useState } from 'react';
import { loadPositions, savePositions } from '../../lib/store';
import { loadWatchlist } from '../../lib/store';
import { DEFAULT_WATCHLIST } from '../../lib/symbols';
import { compact, money, pct, signed } from '../../lib/format';
import type { Position, Quote } from '../../lib/types';

interface Props {
  quotes: Record<string, Quote>;
  onSelect: (symbol: string) => void;
}

interface Evaluated {
  position: Position;
  quote: Quote | null;
  value: number;
  cost: number;
  profit: number;
  profitPct: number;
  dayProfit: number;
  weight: number;
}

export default function Portfolio({ quotes, onSelect }: Props) {
  const [positions, setPositions] = useState<Position[]>(loadPositions);
  const [symbol, setSymbol] = useState('');
  const [quantity, setQuantity] = useState('');
  const [averageCost, setAverageCost] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    savePositions(positions);
  }, [positions]);

  const rows = useMemo<Evaluated[]>(() => {
    const evaluated = positions.map((position) => {
      const quote = quotes[position.symbol] ?? null;
      const price = quote?.price ?? 0;
      const value = price * position.quantity;
      const cost = position.averageCost * position.quantity;
      const dayProfit = (quote?.change ?? 0) * position.quantity;
      return {
        position,
        quote,
        value,
        cost,
        profit: value - cost,
        profitPct: cost ? ((value - cost) / cost) * 100 : 0,
        dayProfit,
        weight: 0,
      };
    });
    const total = evaluated.reduce((sum, row) => sum + row.value, 0);
    return evaluated.map((row) => ({ ...row, weight: total ? (row.value / total) * 100 : 0 }));
  }, [positions, quotes]);

  const totals = rows.reduce(
    (accumulator, row) => ({
      value: accumulator.value + row.value,
      cost: accumulator.cost + row.cost,
      day: accumulator.day + row.dayProfit,
    }),
    { value: 0, cost: 0, day: 0 },
  );
  const profit = totals.value - totals.cost;
  const currency = rows[0]?.quote?.currency ?? 'USD';

  const addPosition = () => {
    const parsedQuantity = Number(quantity);
    const parsedCost = Number(averageCost);
    const clean = symbol.trim().toUpperCase();
    if (!clean || !Number.isFinite(parsedQuantity) || parsedQuantity <= 0 || !Number.isFinite(parsedCost) || parsedCost <= 0) {
      setNotice('Enter a symbol, a quantity and an average cost above zero.');
      return;
    }
    setPositions((previous) => {
      const existing = previous.find((row) => row.symbol === clean);
      if (existing) {
        const totalQuantity = existing.quantity + parsedQuantity;
        const blended = (existing.averageCost * existing.quantity + parsedCost * parsedQuantity) / totalQuantity;
        return previous.map((row) =>
          row.symbol === clean ? { ...row, quantity: totalQuantity, averageCost: Number(blended.toFixed(4)) } : row,
        );
      }
      return [...previous, { symbol: clean, quantity: parsedQuantity, averageCost: parsedCost }];
    });
    setSymbol('');
    setQuantity('');
    setAverageCost('');
    setNotice(null);
  };

  const update = (target: Position, patch: Partial<Position>) => {
    setPositions((previous) => previous.map((row) => (row.symbol === target.symbol ? { ...row, ...patch } : row)));
  };

  return (
    <div className="stack">
      <div className="grid grid--three">
        <div className="metric metric--card">
          <span className="label">Market value</span>
          <b>{money(totals.value, currency)}</b>
          <span className="muted small">{positions.length} positions</span>
        </div>
        <div className="metric metric--card">
          <span className="label">Unrealised P/L</span>
          <b className={profit >= 0 ? 'up' : 'down'}>{signed(profit, currency)}</b>
          <span className={`small ${profit >= 0 ? 'up' : 'down'}`}>{pct(totals.cost ? (profit / totals.cost) * 100 : 0)}</span>
        </div>
        <div className="metric metric--card">
          <span className="label">Day P/L</span>
          <b className={totals.day >= 0 ? 'up' : 'down'}>{signed(totals.day, currency)}</b>
          <span className="muted small">Since previous close</span>
        </div>
      </div>

      <section className="panel">
        <header className="panel__head">
          <div>
            <h2>Positions</h2>
            <p className="panel__sub">Saved in this browser only</p>
          </div>
          <span className="muted small">
            Cost basis {money(totals.cost, currency)}
          </span>
        </header>

        <div className="filters">
          <label className="filters__field">
            <span>Symbol</span>
            <input
              value={symbol}
              onChange={(event) => setSymbol(event.target.value.toUpperCase())}
              placeholder="AAPL"
              list="portfolio-symbols"
              spellCheck={false}
            />
            <datalist id="portfolio-symbols">
              {loadWatchlist(DEFAULT_WATCHLIST).map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </label>
          <label className="filters__field">
            <span>Quantity</span>
            <input value={quantity} onChange={(event) => setQuantity(event.target.value)} inputMode="decimal" placeholder="10" />
          </label>
          <label className="filters__field">
            <span>Average cost</span>
            <input value={averageCost} onChange={(event) => setAverageCost(event.target.value)} inputMode="decimal" placeholder="150.00" />
          </label>
          <button className="button button--primary" onClick={addPosition}>
            Add position
          </button>
        </div>

        {notice ? <p className="banner banner--error">{notice}</p> : null}

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Symbol</th>
                <th scope="col" className="num">Qty</th>
                <th scope="col" className="num">Avg cost</th>
                <th scope="col" className="num">Last</th>
                <th scope="col" className="num">Value</th>
                <th scope="col" className="num">P/L</th>
                <th scope="col" className="num">P/L %</th>
                <th scope="col">Weight</th>
                <th scope="col" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.position.symbol}>
                  <td>
                    <button className="link" onClick={() => onSelect(row.position.symbol)}>
                      {row.position.symbol}
                    </button>
                    <div className="table__sub">{row.quote?.name ?? 'Waiting for quote'}</div>
                  </td>
                  <td className="num">
                    <input
                      className="cell-input"
                      value={row.position.quantity}
                      inputMode="decimal"
                      onChange={(event) =>
                        update(row.position, { quantity: Number(event.target.value.replace(',', '.')) || 0 })
                      }
                    />
                  </td>
                  <td className="num">
                    <input
                      className="cell-input"
                      value={row.position.averageCost}
                      inputMode="decimal"
                      onChange={(event) =>
                        update(row.position, { averageCost: Number(event.target.value.replace(',', '.')) || 0 })
                      }
                    />
                  </td>
                  <td className="num">{row.quote ? money(row.quote.price, row.quote.currency) : '—'}</td>
                  <td className="num">{money(row.value, currency)}</td>
                  <td className={`num ${row.profit >= 0 ? 'up' : 'down'}`}>{signed(row.profit, currency)}</td>
                  <td className={`num ${row.profit >= 0 ? 'up' : 'down'}`}>{pct(row.profitPct)}</td>
                  <td>
                    <span className="table__range">
                      <span className="table__range-fill" style={{ width: `${Math.min(100, row.weight)}%` }} />
                    </span>
                  </td>
                  <td>
                    <button
                      className="icon-button"
                      aria-label={`Remove ${row.position.symbol}`}
                      onClick={() => setPositions((previous) => previous.filter((item) => item.symbol !== row.position.symbol))}
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}
              {!rows.length ? (
                <tr>
                  <td colSpan={9} className="muted">No positions yet. Add one above to track P/L.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        {rows.length ? (
          <div className="allocation">
            <h3>Allocation</h3>
            {rows.map((row) => (
              <div className="allocation__row" key={row.position.symbol}>
                <span>{row.position.symbol}</span>
                <span className="allocation__bar">
                  <span style={{ width: `${row.weight}%` }} />
                </span>
                <b>{row.weight.toFixed(1)}%</b>
                <span className="muted">{compact(row.position.quantity)} units</span>
              </div>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
