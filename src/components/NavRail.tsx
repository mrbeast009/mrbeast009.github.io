export type ViewId = 'terminal' | 'markets' | 'screener' | 'portfolio' | 'alerts';

interface Props {
  active: ViewId;
  onChange: (view: ViewId) => void;
  badge?: number;
}

const ITEMS: Array<{ id: ViewId; label: string; path: string }> = [
  { id: 'terminal', label: 'Terminal', path: 'M3 17 L8 11 L12 14 L20 4 M20 4 L20 9 M20 4 L15 4' },
  { id: 'markets', label: 'Markets', path: 'M4 20 L4 4 M4 20 L20 20 M7 16 L11 10 L15 13 L20 6' },
  { id: 'screener', label: 'Screener', path: 'M4 5 H20 M7 12 H17 M10 19 H14' },
  { id: 'portfolio', label: 'Portfolio', path: 'M4 8 H20 V19 H4 Z M9 8 V5 H15 V8' },
  { id: 'alerts', label: 'Alerts', path: 'M6 16 V11 A6 6 0 0 1 18 11 V16 L20 18 H4 Z M10 20 H14' },
];

export default function NavRail({ active, onChange, badge = 0 }: Props) {
  return (
    <nav className="rail" aria-label="Sections">
      {ITEMS.map((item) => (
        <button
          key={item.id}
          className={`rail__button ${active === item.id ? 'is-active' : ''}`}
          onClick={() => onChange(item.id)}
          aria-current={active === item.id}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d={item.path} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>{item.label}</span>
          {item.id === 'alerts' && badge > 0 ? <em className="rail__badge">{badge}</em> : null}
        </button>
      ))}
    </nav>
  );
}
