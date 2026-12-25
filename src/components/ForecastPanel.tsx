import type { Prediction } from '../lib/predict';
import { money, pct } from '../lib/format';

interface Props {
  prediction: Prediction | null;
  horizon: number;
  onHorizon: (horizon: number) => void;
  currency: string;
  loading: boolean;
}

const HORIZONS = [
  { value: 1, label: '1D' },
  { value: 5, label: '1W' },
  { value: 10, label: '2W' },
  { value: 20, label: '1M' },
];

export default function ForecastPanel({ prediction, horizon, onHorizon, currency, loading }: Props) {
  const expected = prediction?.expectedPct ?? 0;
  const dir = expected > 0 ? 'up' : expected < 0 ? 'down' : 'flat';
  const last = prediction ? prediction.path[prediction.path.length - 1] : null;

  return (
    <section className="panel forecast">
      <header className="panel__head">
        <div>
          <h2>Forecast engine</h2>
          <p className="panel__sub">Five algorithms · weighted signal</p>
        </div>
      </header>

      <div className="segmented segmented--tight" role="group" aria-label="Forecast horizon">
        {HORIZONS.map((item) => (
          <button
            key={item.value}
            className={horizon === item.value ? 'is-active' : ''}
            onClick={() => onHorizon(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading && !prediction ? <p className="muted small">Building the forecast…</p> : null}

      {prediction ? (
        <>
          <div className="forecast__target">
            <span className="label">Target · {horizon} session{horizon === 1 ? '' : 's'}</span>
            <span className={`forecast__value ${dir}`}>{money(prediction.target, currency)}</span>
            <span className={`forecast__delta ${dir}`}>{pct(expected)}</span>
            {last ? (
              <span className="muted small">
                Range {money(last.low, currency)} – {money(last.high, currency)}
              </span>
            ) : null}
          </div>

          <div className="meter">
            <span className="label">Confidence</span>
            <div className="meter__track">
              <span className="meter__fill" style={{ width: `${prediction.confidence}%` }} />
            </div>
            <span className="meter__value">{prediction.confidence}%</span>
          </div>

          <dl className="mini-stats">
            <div>
              <dt>Volatility / day</dt>
              <dd>{prediction.volatility.toFixed(2)}%</dd>
            </div>
            <div>
              <dt>Signal score</dt>
              <dd>{prediction.ensemble.toFixed(3)}</dd>
            </div>
            <div>
              <dt>Hit rate</dt>
              <dd>{prediction.backtest ? `${prediction.backtest.hitRate.toFixed(0)}%` : 'n/a'}</dd>
            </div>
            <div>
              <dt>Mean error</dt>
              <dd>{prediction.backtest ? `${prediction.backtest.meanAbsErrorPct.toFixed(2)}%` : 'n/a'}</dd>
            </div>
          </dl>

          <div className="signals signals--compact">
            <div className="signals__row signals__row--head">
              <span>Algorithm</span>
              <span>Weight</span>
              <span>Bias</span>
            </div>
            {prediction.signals.map((signal) => {
              const bullish = signal.score >= 0;
              const width = Math.min(100, Math.abs(signal.score) * 100);
              return (
                <div className="signals__row" key={signal.id} title={signal.detail}>
                  <span className="signals__label">{signal.label}</span>
                  <span className="signals__weight">{Math.round(signal.weight * 100)}%</span>
                  <span className="signals__bar">
                    <span className="signals__axis" />
                    <span
                      className={`signals__fill ${bullish ? 'up' : 'down'}`}
                      style={{ width: `${width / 2}%`, left: bullish ? '50%' : `${50 - width / 2}%` }}
                    />
                  </span>
                </div>
              );
            })}
          </div>

          <div className="forecast__path">
            <div className="forecast__path-head">
              <span>Projection</span>
              <span>Price</span>
              <span>Range</span>
            </div>
            {prediction.path.slice(0, 10).map((point) => (
              <div className="forecast__path-row" key={point.step}>
                <span>Session {point.step}</span>
                <span className={dir}>{money(point.price, currency)}</span>
                <span className="muted">
                  {money(point.low, currency)} – {money(point.high, currency)}
                </span>
              </div>
            ))}
          </div>

          <p className="fineprint">
            Statistical estimate from historical prices. Not investment advice.
            {prediction.backtest ? ` Tested on ${prediction.backtest.samples} past sessions.` : ''}
          </p>
        </>
      ) : null}
    </section>
  );
}
