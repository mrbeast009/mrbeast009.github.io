import { useMemo } from 'react';
import AssetCards from '../AssetCard';
import Heatmap from '../Heatmap';
import MoversPanel from '../MoversPanel';
import { CROSS_ASSETS, EQUITIES, INDEX_PROXIES, SCREENER_UNIVERSE, SECTORS, TAPE_SYMBOLS } from '../../lib/symbols';
import { pct } from '../../lib/format';
import type { Quote } from '../../lib/types';

interface Props {
  quotes: Record<string, Quote>;
  onSelect: (symbol: string) => void;
}

export default function Markets({ quotes, onSelect }: Props) {
  const breadth = useMemo(() => {
    const rows = SCREENER_UNIVERSE.map((symbol) => quotes[symbol]).filter((quote): quote is Quote => Boolean(quote));
    const advancers = rows.filter((quote) => quote.percentChange > 0).length;
    const decliners = rows.filter((quote) => quote.percentChange < 0).length;
    const average = rows.length ? rows.reduce((sum, quote) => sum + quote.percentChange, 0) / rows.length : 0;
    const strongest = [...rows].sort((a, b) => b.percentChange - a.percentChange)[0];
    const weakest = [...rows].sort((a, b) => a.percentChange - b.percentChange)[0];
    return { total: rows.length, advancers, decliners, average, strongest, weakest };
  }, [quotes]);

  const regions = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>();
    EQUITIES.forEach((item) => {
      const quote = quotes[item.symbol];
      if (!quote) return;
      const entry = map.get(item.region) ?? { sum: 0, count: 0 };
      entry.sum += quote.percentChange;
      entry.count += 1;
      map.set(item.region, entry);
    });
    return [...map.entries()]
      .map(([region, entry]) => ({ region, average: entry.sum / entry.count, count: entry.count }))
      .sort((a, b) => b.average - a.average);
  }, [quotes]);

  return (
    <div className="stack">
      <section className="panel">
        <header className="panel__head">
          <h2>Global indices</h2>
          <span className="muted small">ETF proxies · real-time quotes</span>
        </header>
        <AssetCards items={INDEX_PROXIES} quotes={quotes} onSelect={onSelect} />
      </section>

      <div className="grid grid--two">
        <Heatmap items={SECTORS} quotes={quotes} onSelect={onSelect} title="US sector heatmap" subtitle="11 SPDR sector funds" />
        <section className="panel">
          <header className="panel__head">
            <h2>Market breadth</h2>
            <span className="muted small">{breadth.total} symbols</span>
          </header>
          <div className="metric-grid">
            <div className="metric">
              <span className="label">Advancers</span>
              <b className="up">{breadth.advancers}</b>
            </div>
            <div className="metric">
              <span className="label">Decliners</span>
              <b className="down">{breadth.decliners}</b>
            </div>
            <div className="metric">
              <span className="label">Average move</span>
              <b className={breadth.average >= 0 ? 'up' : 'down'}>{pct(breadth.average)}</b>
            </div>
            <div className="metric">
              <span className="label">Strongest</span>
              <b>{breadth.strongest ? `${breadth.strongest.symbol} ${pct(breadth.strongest.percentChange)}` : '—'}</b>
            </div>
            <div className="metric">
              <span className="label">Weakest</span>
              <b>{breadth.weakest ? `${breadth.weakest.symbol} ${pct(breadth.weakest.percentChange)}` : '—'}</b>
            </div>
            <div className="metric">
              <span className="label">Feed</span>
              <b>{quotes[SCREENER_UNIVERSE[0]]?.source === 'live' ? 'Live' : 'Demo'}</b>
            </div>
          </div>
          <div className="breadth-bar">
            <span
              className="breadth-bar__up"
              style={{ flexGrow: Math.max(1, breadth.advancers) }}
            />
            <span className="breadth-bar__flat" style={{ flexGrow: Math.max(1, breadth.total - breadth.advancers - breadth.decliners) }} />
            <span className="breadth-bar__down" style={{ flexGrow: Math.max(1, breadth.decliners) }} />
          </div>
          <p className="fineprint">Breadth counts the {breadth.total} equities and index proxies in the directory.</p>
        </section>
      </div>

      <div className="grid grid--two">
        <section className="panel">
          <header className="panel__head">
            <h2>Cross assets</h2>
            <span className="muted small">Crypto, FX and metals</span>
          </header>
          <AssetCards items={CROSS_ASSETS} quotes={quotes} onSelect={onSelect} columns={2} />
        </section>
        <MoversPanel symbols={TAPE_SYMBOLS} quotes={quotes} onSelect={onSelect} />
      </div>

      <section className="panel panel--table">
        <header className="panel__head">
          <h2>Regional performance</h2>
          <span className="muted small">Average move of the listed equities</span>
        </header>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Region</th>
                <th scope="col" className="num">Symbols</th>
                <th scope="col" className="num">Average move</th>
                <th scope="col">Trend</th>
              </tr>
            </thead>
            <tbody>
              {regions.map((row) => (
                <tr key={row.region}>
                  <td>{row.region}</td>
                  <td className="num muted">{row.count}</td>
                  <td className={`num ${row.average >= 0 ? 'up' : 'down'}`}>{pct(row.average)}</td>
                  <td>
                    <span className="table__range">
                      <span
                        className={`table__range-fill ${row.average >= 0 ? 'is-up' : 'is-down'}`}
                        style={{ width: `${Math.min(100, Math.abs(row.average) * 25)}%` }}
                      />
                    </span>
                  </td>
                </tr>
              ))}
              {!regions.length ? (
                <tr>
                  <td colSpan={4} className="muted">Quotes are loading…</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
