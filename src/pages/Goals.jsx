import { useState } from 'react';
import { Repeat, Gauge, CalendarClock } from 'lucide-react';
import { Card, Empty } from '../components/ui.jsx';
import { Ring, ForecastChart } from '../components/charts.jsx';
import { inr, pct, catColor } from '../components/format.js';

export default function Goals({ data, trained, goalTarget, setGoalTarget }) {
  const { goal, subs, forecast, months, spend, anomalies } = data;
  const [sel, setSel] = useState('total');
  const subYear = subs.reduce((s, x) => s + x.yearlyCost, 0);
  const m = trained.metrics;

  // Total series = spend minus flagged one-offs (the forecast is trained without them).
  const anomalyByMonth = months.map((mm) => anomalies.filter((t) => t.date.startsWith(mm)).reduce((s, t) => s + t.amount, 0));
  const totalClean = spend.map((v, i) => v - anomalyByMonth[i]);
  const series = sel === 'total'
    ? { history: totalClean, next: forecast.total.next, error: forecast.total.error, fitted: false }
    : (() => { const c = forecast.perCategory.find((x) => x.category === sel); return { history: c.history, next: c.next, error: c.rmse, fitted: true, intercept: c.intercept, slope: c.slope, r2: c.r2 }; })();

  const eta = Number.isFinite(goal.monthsToGoal)
    ? (() => { const d = new Date(Date.UTC(2026, 11 + goal.monthsToGoal, 1)); return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' }); })()
    : '—';

  return (
    <>
      <div className="grid row-2b">
        <Card title="Savings goal" sub="Saved so far = 12-month income minus spend"
          right={<label className="field" style={{ width: 150 }}><span className="sr-only" style={{ display: 'none' }}>Goal</span>
            <input className="input num" type="number" min="1000" step="10000" value={goalTarget} aria-label="Savings goal amount"
              onChange={(e) => setGoalTarget(Math.max(1000, Number(e.target.value) || 0))} /></label>}>
          <div className="goal-ring-wrap">
            <Ring value={goal.progress} label="of goal saved" />
            <div className="stat-list">
              <div className="stat"><small>Saved</small><div className="num">{inr(goal.saved)}</div></div>
              <div className="stat"><small>Remaining</small><div className="num">{inr(goal.remaining)}</div></div>
              <div className="stat"><small>Avg saved / month</small><div className="num">{inr(goal.monthlySavings)}</div></div>
              <div className="stat" style={{ background: 'var(--accent-soft)', borderColor: 'transparent' }}>
                <small style={{ color: 'var(--accent)' }}>Months to reach it</small>
                <div className="num" style={{ color: 'var(--accent)' }}>{Number.isFinite(goal.monthsToGoal) ? goal.monthsToGoal : 'Never'}</div>
              </div>
            </div>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 0, display: 'flex', gap: 6, alignItems: 'center' }}>
            <CalendarClock size={14} /> {goal.remaining === 0 ? 'Goal reached.' : `At the current pace you reach ${inr(goal.target)} around ${eta}.`}
          </p>
        </Card>

        <Card title="Detected subscriptions" sub="Recurring payments: same merchant, similar amount, roughly monthly" right={<Repeat size={18} color="var(--accent)" />}>
          {subs.length === 0 ? <Empty title="No recurring payments found">Nothing repeats monthly at a steady amount.</Empty> : (
            <>
              <div className="sub-list">
                {subs.map((s) => (
                  <div className="sub-row" key={s.merchant}>
                    <div className="sub-logo" style={{ background: catColor(s.category) }}>{s.merchant.slice(0, 2)}</div>
                    <div>
                      <div style={{ fontWeight: 700 }}>{s.merchant}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{inr(s.avgAmount)} every ~{Math.round(s.cadenceDays)} days · {s.count} payments · {s.category}</div>
                    </div>
                    <div className="num" style={{ fontWeight: 700 }}>{inr(s.yearlyCost)}<span style={{ color: 'var(--text-3)', fontWeight: 500 }}>/yr</span></div>
                  </div>
                ))}
              </div>
              <div className="sub-total"><span>Total yearly cost</span><b className="num" style={{ fontSize: 20 }}>{inr(subYear)}</b></div>
            </>
          )}
        </Card>
      </div>

      <Card className="mt" title="Spend forecast" sub="Least-squares trend on monthly totals · one-off anomalies excluded · whisker = ± error (regression RMSE)"
        right={<select className="select" value={sel} onChange={(e) => setSel(e.target.value)} aria-label="Forecast category">
          <option value="total">All spending</option>
          {forecast.perCategory.map((c) => <option key={c.category} value={c.category}>{c.category}</option>)}
        </select>}>
        <ForecastChart months={months} {...series} />
        <div className="legend" style={{ marginTop: 10 }}>
          <span><b className="num">{inr(series.next)}</b>&nbsp;± {inr(series.error)} next month</span>
          {series.fitted && <span>trend {series.slope >= 0 ? '+' : ''}{inr(series.slope)}/month · R² {series.r2.toFixed(2)}</span>}
          {!series.fitted && <span>Back-test (fit on 11 months, predict month 12): off by {pct(forecast.backtest.pctError)}</span>}
        </div>
      </Card>

      <Card className="mt" title="Model metrics" sub={`Multinomial Naive Bayes · ${trained.model.vocabSize}-word vocabulary · scored on rows the model never saw`} right={<Gauge size={18} color="var(--accent)" />}>
        <div className="grid kpis" style={{ marginBottom: 16 }}>
          <div className="stat"><small>Test accuracy</small><div className="num">{pct(m.accuracy)}</div></div>
          <div className="stat"><small>Correct</small><div className="num">{m.correct} / {m.total}</div></div>
          <div className="stat"><small>Train / test split</small><div className="num">{trained.trainSize} / {trained.testSize}</div><span style={{ fontSize: 11, color: 'var(--text-3)' }}>{Math.round((trained.trainSize / (trained.trainSize + trained.testSize)) * 100)}% / {Math.round((trained.testSize / (trained.trainSize + trained.testSize)) * 100)}% of {trained.trainSize + trained.testSize} rows</span></div>
          <div className="stat"><small>Anomalies (z ≥ 3.5)</small><div className="num">{anomalies.length}</div></div>
        </div>
        <div className="table-wrap" style={{ margin: 0 }}>
          <table className="metric-table">
            <thead><tr><th>Category</th><th>Accuracy (recall)</th><th>Precision</th><th>F1</th><th>Test rows</th></tr></thead>
            <tbody>
              {m.perCategory.map((c) => (
                <tr key={c.category}>
                  <td><span className="cat-tag"><span className="dot" style={{ background: catColor(c.category) }} />{c.category}</span></td>
                  <td className="num" style={{ fontWeight: 700, color: c.recall < 0.8 ? 'var(--bad)' : 'inherit' }}>{pct(c.recall)} <span style={{ color: 'var(--text-3)', fontWeight: 500 }}>({Math.round(c.recall * c.support)}/{c.support})</span></td>
                  <td className="num">{pct(c.precision)}</td>
                  <td><div className="f1"><span className="f1-bar"><i style={{ width: `${c.f1 * 100}%` }} /></span><span className="num">{c.f1.toFixed(2)}</span></div></td>
                  <td className="num">{c.support}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
