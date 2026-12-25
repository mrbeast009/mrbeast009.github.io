import { useMemo, useState } from 'react';
import NavRail, { type ViewId } from './components/NavRail';
import SearchBar from './components/SearchBar';
import TickerTape from './components/TickerTape';
import Terminal from './components/views/Terminal';
import Markets from './components/views/Markets';
import Screener from './components/views/Screener';
import Portfolio from './components/views/Portfolio';
import Alerts, { isTriggered } from './components/views/Alerts';
import { useQuotes } from './hooks/useQuotes';
import { clearCache, isLive, providerName } from './lib/data';
import { CORE_SYMBOLS, DEFAULT_WATCHLIST, SCREENER_UNIVERSE, TAPE_SYMBOLS } from './lib/symbols';
import { loadAlerts, loadWatchlist, saveWatchlist } from './lib/store';
import { clockTime } from './lib/format';

const REFRESH_MS = isLive ? 60_000 : 5_000;

const VIEW_META: Record<ViewId, { title: string; sub: string }> = {
  terminal: { title: 'Terminal', sub: 'Quote, chart, technicals and forecast engine' },
  markets: { title: 'Markets', sub: 'World indices, sector heatmap, breadth and cross assets' },
  screener: { title: 'Screener', sub: 'Worldwide equities sorted and filtered in one table' },
  portfolio: { title: 'Portfolio', sub: 'Positions, market value and profit and loss' },
  alerts: { title: 'Alerts', sub: 'Price levels watched on every refresh' },
};

export default function App() {
  const [view, setView] = useState<ViewId>('terminal');
  const [watchlist, setWatchlist] = useState<string[]>(() => loadWatchlist(DEFAULT_WATCHLIST));
  const [selected, setSelected] = useState<string>(() => loadWatchlist(DEFAULT_WATCHLIST)[0] ?? 'AAPL');

  const tracked = useMemo(() => {
    const base = [...CORE_SYMBOLS, ...watchlist, selected];
    if (view === 'markets' || view === 'screener') base.push(...SCREENER_UNIVERSE);
    return Array.from(new Set(base));
  }, [watchlist, selected, view]);

  const { quotes, errors, lastSync, refresh } = useQuotes(tracked, REFRESH_MS);

  const triggeredAlerts = useMemo(
    () => loadAlerts().filter((alert) => isTriggered(alert, quotes[alert.symbol])).length,
    [quotes],
  );

  const openSymbol = (symbol: string) => {
    setSelected(symbol);
    setView('terminal');
  };

  const addSymbol = (symbol: string) => {
    const clean = symbol.trim().toUpperCase();
    if (!clean) return;
    setWatchlist((previous) => {
      const next = previous.includes(clean) ? previous : [clean, ...previous];
      saveWatchlist(next);
      return next;
    });
    openSymbol(clean);
  };

  const removeSymbol = (symbol: string) => {
    setWatchlist((previous) => {
      const next = previous.filter((item) => item !== symbol);
      saveWatchlist(next);
      if (symbol === selected && next.length) setSelected(next[0]);
      return next;
    });
  };

  const refreshAll = () => {
    clearCache();
    refresh();
  };

  const meta = VIEW_META[view];
  const globalError = errors['*'];

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">
            <svg viewBox="0 0 28 28" width="24" height="24">
              <path d="M2 19 L8 12 L13 16 L21 6 L26 9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="26" cy="9" r="2.4" fill="currentColor" />
            </svg>
          </span>
          <div>
            <h1 className="brand__name">Global Tape</h1>
            <p className="brand__sub">Worldwide market terminal</p>
          </div>
        </div>

        <SearchBar onAdd={addSymbol} existing={watchlist} />

        <div className="topbar__status">
          <span className={`status ${isLive ? 'status--live' : 'status--demo'}`}>
            <span className="status__dot" />
            {isLive ? 'Live data' : 'Demo data'}
          </span>
          <span className="muted status__time">{lastSync ? `Synced ${clockTime(lastSync)}` : 'Syncing…'}</span>
          <button className="button" onClick={refreshAll}>
            Refresh
          </button>
        </div>
      </header>

      <TickerTape symbols={TAPE_SYMBOLS} quotes={quotes} onSelect={openSymbol} />

      {!isLive ? (
        <p className="banner banner--info">
          Demo feed: prices are simulated. The data server is not running. Start it with <code>npm run dev</code> (or
          <code>npm start</code> after a build) to get real market data.
        </p>
      ) : null}

      {globalError ? <p className="banner banner--error">{globalError}</p> : null}

      <div className="shell">
        <NavRail active={view} onChange={setView} badge={triggeredAlerts} />

        <main className="main">
          <div className="view-head">
            <div>
              <h2>{meta.title}</h2>
              <p>{meta.sub}</p>
            </div>
            <span className="muted small">
              {providerName} · refresh every {Math.round(REFRESH_MS / 1000)}s
            </span>
          </div>

          {view === 'terminal' ? (
            <Terminal
              symbol={selected}
              quotes={quotes}
              errors={errors}
              watchlist={watchlist}
              onSelect={openSymbol}
              onRemove={removeSymbol}
              refreshMs={REFRESH_MS}
            />
          ) : null}

          {view === 'markets' ? <Markets quotes={quotes} onSelect={openSymbol} /> : null}

          {view === 'screener' ? (
            <Screener
              symbols={SCREENER_UNIVERSE}
              quotes={quotes}
              errors={errors}
              onSelect={openSymbol}
              onAdd={addSymbol}
              watchlist={watchlist}
            />
          ) : null}

          {view === 'portfolio' ? <Portfolio quotes={quotes} onSelect={openSymbol} /> : null}

          {view === 'alerts' ? <Alerts quotes={quotes} onSelect={openSymbol} /> : null}
        </main>
      </div>

      <footer className="footer">
        <span>Data: {providerName}. Forecasts use historical closes only. Past results do not guarantee future results.</span>
        <span className="muted">Positions and alerts are saved in this browser.</span>
      </footer>
    </div>
  );
}
