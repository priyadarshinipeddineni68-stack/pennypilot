import { Wallet, ArrowDownRight, PiggyBank, TrendingUp, Sparkles, ArrowRight } from 'lucide-react';
import { Card, InsightItem } from '../components/ui.jsx';
import { IncomeSpendChart, Donut, BudgetBars } from '../components/charts.jsx';
import { inr, pct } from '../components/format.js';

function Kpi({ label, value, foot, icon: Icon, tone, hero }) {
  return (
    <div className={`card kpi ${hero ? 'hero' : ''}`}>
      <div className="kpi-top">
        <span>{label}</span>
        <span className="kpi-icon" style={hero ? {} : { background: `var(--${tone}-soft)`, color: `var(--${tone})` }}><Icon size={17} /></span>
      </div>
      <div className="kpi-val num">{value}</div>
      <div className="kpi-foot">{foot}</div>
    </div>
  );
}

export default function Dashboard({ data, go }) {
  const { totalIncome, totalSpend, rate, forecast, months, income, spend, catTotals, budget, insights, note, anomalies } = data;
  const lastSpend = spend[spend.length - 1];
  const change = (forecast.total.next - lastSpend) / lastSpend;
  return (
    <>
      <div className="grid kpis">
        <Kpi label="Total income" value={inr(totalIncome)} icon={Wallet} tone="good" foot={<>avg {inr(totalIncome / 12)} / month</>} />
        <Kpi label="Total spend" value={inr(totalSpend)} icon={ArrowDownRight} tone="accent" foot={<>avg {inr(totalSpend / 12)} / month · {anomalies.length} unusual bills</>} />
        <Kpi label="Savings rate" value={pct(rate.rate)} icon={PiggyBank} tone={rate.met ? 'good' : 'bad'}
          foot={<><span className={`badge ${rate.met ? 'b-good' : 'b-bad'}`}>{rate.met ? 'Goal met' : 'Below goal'}</span> target {pct(rate.target, 0)}</>} />
        <Kpi hero label="Forecast next month" value={inr(forecast.total.next)} icon={TrendingUp}
          foot={<>± {inr(forecast.total.error)} · {change >= 0 ? '+' : ''}{pct(change)} vs last month</>} />
      </div>

      <div className="grid row-2 mt">
        <Card title="Income vs spend" sub="Monthly totals · red rings mark months you spent more than you earned"
          right={<div className="legend"><span><i className="dot" style={{ background: 'var(--income)' }} />Income</span><span><i className="dot" style={{ background: 'var(--spend)' }} />Spend</span></div>}>
          <IncomeSpendChart months={months} income={income} spend={spend} />
        </Card>
        <Card title="Spend by category" sub="Categories predicted by the classifier">
          <Donut data={catTotals} />
        </Card>
      </div>

      <div className="grid row-2b mt">
        <Card title="50/30/20 budget" sub="Share of 12-month income · tick = target">
          <BudgetBars budget={budget} />
        </Card>
        <Card className="coach" title={<span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Sparkles size={16} color="var(--accent)" /> Money coach</span>}
          right={<span className="badge b-accent">Rule-based note</span>}>
          <p className="coach-text">{note}</p>
          <p style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 0 }}>Written from a template filled with the computed insights below. No language model is used.</p>
        </Card>
      </div>

      <Card className="mt" title="Insights" sub={`${insights.length} rules fired · each carries a code you can trace to src/ml/insights.js`}
        right={<button className="btn btn-ghost" onClick={() => go('goals')}>Goals <ArrowRight size={15} /></button>}>
        <div className="insight-list">
          {insights.map((i) => <InsightItem key={i.code} ins={i} />)}
        </div>
      </Card>
    </>
  );
}
