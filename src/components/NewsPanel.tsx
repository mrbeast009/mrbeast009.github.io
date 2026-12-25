import { useEffect, useState } from 'react';
import { getNews, isNewsLive } from '../lib/news';
import { timeAgo } from '../lib/format';
import type { NewsItem } from '../lib/types';

interface Props {
  symbol: string;
}

export default function NewsPanel({ symbol }: Props) {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getNews(symbol)
      .then((result) => {
        if (cancelled) return;
        setItems(result.items);
        setNote(result.note ?? null);
      })
      .catch(() => {
        if (!cancelled) setNote('Could not load headlines.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  return (
    <section className="panel">
      <header className="panel__head">
        <div>
          <h2>Company news</h2>
          <p className="panel__sub">{symbol} · newest first</p>
        </div>
        <span className={`pill ${isNewsLive ? 'pill--live' : 'pill--demo'}`}>{isNewsLive ? 'Finnhub' : 'Demo'}</span>
      </header>

      {!isNewsLive ? <p className="fineprint">Demo headlines are built from the simulated price data. Add VITE_FINNHUB_API_KEY for real news.</p> : null}
      {note ? <p className="fineprint">{note}</p> : null}
      {loading && !items.length ? <p className="muted small">Loading headlines…</p> : null}

      <ul className="news">
        {items.map((item) => (
          <li className="news__item" key={item.id}>
            <div className="news__meta">
              <span className="news__source">{item.source}</span>
              <span className="muted small">{timeAgo(item.publishedAt)}</span>
            </div>
            {item.url ? (
              <a className="news__headline" href={item.url} target="_blank" rel="noreferrer">
                {item.headline}
              </a>
            ) : (
              <p className="news__headline">{item.headline}</p>
            )}
          </li>
        ))}
      </ul>

      {!loading && !items.length && !note ? <p className="muted small">No headlines.</p> : null}
    </section>
  );
}
