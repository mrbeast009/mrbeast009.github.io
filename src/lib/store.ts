import type { Position, PriceAlert } from './types';

const POSITIONS_KEY = 'global-tape.positions.v1';
const ALERTS_KEY = 'global-tape.alerts.v1';
const WATCHLIST_KEY = 'global-tape.watchlist.v2';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage may be blocked */
  }
}

export function loadPositions(): Position[] {
  const rows = read<Position[]>(POSITIONS_KEY, []);
  return Array.isArray(rows) ? rows.filter((row) => typeof row.symbol === 'string') : [];
}

export function savePositions(rows: Position[]): void {
  write(POSITIONS_KEY, rows);
}

export function loadAlerts(): PriceAlert[] {
  const rows = read<PriceAlert[]>(ALERTS_KEY, []);
  return Array.isArray(rows) ? rows.filter((row) => typeof row.symbol === 'string') : [];
}

export function saveAlerts(rows: PriceAlert[]): void {
  write(ALERTS_KEY, rows);
}

export function loadWatchlist(fallback: string[]): string[] {
  const rows = read<string[]>(WATCHLIST_KEY, fallback);
  return Array.isArray(rows) && rows.length && rows.every((row) => typeof row === 'string') ? rows : fallback;
}

export function saveWatchlist(rows: string[]): void {
  write(WATCHLIST_KEY, rows);
}
