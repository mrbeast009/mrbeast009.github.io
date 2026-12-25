import { useEffect, useState } from 'react';
import { getFundamentals } from '../lib/data';
import { compactMoney, money } from '../lib/format';
import type { Fundamentals } from '../lib/types';

interface Props {
  symbol: string;
}

export default function FundamentalsPanel({ symbol }: Props) {
  const [data, setData] = useState<Fundamentals | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getFundamentals(symbol)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch(() => {
        if (!cancelled) setData(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  const tag = data?.source === 'live' ? 'Live' : data?.source === 'demo' ? 'Demo' : 'No data';

  return (
    <section className="panel">
      <header className="panel__head">
        <div>
          <h2>Fundamentals</h2>
          <p className="panel__sub">{symbol} · company valuation</p>
        </div>
        <span className={`pill ${data?.source === 'live' ? 'pill--live' : data?.source === 'demo' ? 'pill--demo' : ''}`}>{tag}</span>
      </header>

      <div className="fund-grid">
        <div className="fund">
          <span className="label">Market cap</span>
          <b>{data?.marketCap ? compactMoney(data.marketCap, data.currency) : loading ? '…' : '—'}</b>
        </div>
        <div className="fund">
          <span className="label">P/E (TTM)</span>
          <b>{data?.peRatio ? data.peRatio.toFixed(2) : loading ? '…' : '—'}</b>
        </div>
        <div className="fund">
          <span className="label">EPS (TTM)</span>
          <b>{data?.eps ? money(data.eps, data.currency) : loading ? '…' : '—'}</b>
        </div>
        <div className="fund">
          <span className="label">Dividend yield</span>
          <b>{data && data.dividendYield !== null ? `${data.dividendYield.toFixed(2)}%` : loading ? '…' : '—'}</b>
        </div>
      </div>

      {data?.note ? <p className="fineprint">{data.note}</p> : null}
    </section>
  );
}
