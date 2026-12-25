import { useEffect, useMemo, useState } from 'react';
import { loadAlerts, saveAlerts } from '../../lib/store';
import { clockTime, money, pct } from '../../lib/format';
import type { PriceAlert, Quote } from '../../lib/types';

interface Props {
  quotes: Record<string, Quote>;
  onSelect: (symbol: string) => void;
}

export function isTriggered(alert: PriceAlert, quote: Quote | undefined): boolean {
  if (!quote) return false;
  return alert.direction === 'above' ? quote.price >= alert.price : quote.price <= alert.price;
}

export default function Alerts({ quotes, onSelect }: Props) {
  const [alerts, setAlerts] = useState<PriceAlert[]>(loadAlerts);
  const [symbol, setSymbol] = useState('');
  const [direction, setDirection] = useState<'above' | 'below'>('above');
  const [price, setPrice] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    saveAlerts(alerts);
  }, [alerts]);

  const rows = useMemo(
    () =>
      alerts.map((alert) => ({
        alert,
        quote: quotes[alert.symbol],
        triggered: isTriggered(alert, quotes[alert.symbol]),
      })),
    [alerts, quotes],
  );

  const addAlert = () => {
    const clean = symbol.trim().toUpperCase();
    const parsedPrice = Number(price);
    if (!clean || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setNotice('Enter a symbol and a price above zero.');
      return;
    }
    const quote = quotes[clean];
    setAlerts((previous) => [
      {
        id: `${clean}-${Date.now()}`,
        symbol: clean,
        direction,
        price: quote ? Number(parsedPrice.toFixed(4)) : parsedPrice,
        createdAt: Date.now(),
      },
      ...previous,
    ]);
    setSymbol('');
    setPrice('');
    setNotice(null);
  };

  const prefill = (alert: PriceAlert) => {
    setSymbol(alert.symbol);
    setDirection(alert.direction === 'above' ? 'below' : 'above');
    setPrice(alert.price.toFixed(2));
  };

  return (
    <div className="stack">
      <section className="panel">
        <header className="panel__head">
          <div>
            <h2>Price alerts</h2>
            <p className="panel__sub">Checked on every quote refresh while this tab is open</p>
          </div>
          <span className="muted small">{rows.filter((row) => row.triggered).length} triggered</span>
        </header>

        <div className="filters">
          <label className="filters__field">
            <span>Symbol</span>
            <input
              value={symbol}
              onChange={(event) => setSymbol(event.target.value.toUpperCase())}
              placeholder="NVDA"
              spellCheck={false}
            />
          </label>
          <label className="filters__field">
            <span>Direction</span>
            <select value={direction} onChange={(event) => setDirection(event.target.value as 'above' | 'below')}>
              <option value="above">Price rises above</option>
              <option value="below">Price falls below</option>
            </select>
          </label>
          <label className="filters__field">
            <span>Price</span>
            <input value={price} onChange={(event) => setPrice(event.target.value)} inputMode="decimal" placeholder="200.00" />
          </label>
          <button className="button button--primary" onClick={addAlert}>
            Add alert
          </button>
        </div>

        {notice ? <p className="banner banner--error">{notice}</p> : null}

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Symbol</th>
                <th scope="col">Condition</th>
                <th scope="col" className="num">Target</th>
                <th scope="col" className="num">Last</th>
                <th scope="col" className="num">Distance</th>
                <th scope="col">Status</th>
                <th scope="col">Created</th>
                <th scope="col" />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ alert, quote, triggered }) => {
                const distance = quote ? ((alert.price - quote.price) / quote.price) * 100 : NaN;
                return (
                  <tr key={alert.id} className={triggered ? 'is-triggered' : ''}>
                    <td>
                      <button className="link" onClick={() => onSelect(alert.symbol)}>
                        {alert.symbol}
                      </button>
                    </td>
                    <td className="muted">{alert.direction === 'above' ? 'Rises above' : 'Falls below'}</td>
                    <td className="num">{money(alert.price, quote?.currency ?? 'USD')}</td>
                    <td className="num">{quote ? money(quote.price, quote.currency) : '—'}</td>
                    <td className="num">{Number.isFinite(distance) ? pct(distance) : '—'}</td>
                    <td>
                      <span className={`pill ${triggered ? 'pill--hit' : 'pill--waiting'}`}>
                        {triggered ? 'Triggered' : 'Waiting'}
                      </span>
                    </td>
                    <td className="muted small">{clockTime(alert.createdAt)}</td>
                    <td className="num">
                      <button className="icon-button icon-button--text" onClick={() => prefill(alert)} title="Create the opposite alert">
                        Flip
                      </button>
                      <button
                        className="icon-button"
                        aria-label={`Delete alert for ${alert.symbol}`}
                        onClick={() => setAlerts((previous) => previous.filter((row) => row.id !== alert.id))}
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!rows.length ? (
                <tr>
                  <td colSpan={8} className="muted">No alerts yet. Add a level above.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
