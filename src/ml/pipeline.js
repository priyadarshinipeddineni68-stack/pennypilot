// Glue: data -> classifier -> anomalies -> forecast -> rules. Used by the UI and the docs script.
import { BUCKET, monthList } from '../data/transactions.js';
import { trainAndEvaluate, predictNB } from './naiveBayes.js';
import { forecastByCategory } from './forecast.js';
import { detectAnomalies } from './anomaly.js';
import {
  budget503020, detectSubscriptions, savingsRate, savingsGoal, overspendMonths, buildInsights, coachNote,
} from './insights.js';

export function trainModel(labelledRows) {
  return trainAndEvaluate(labelledRows, { trainRatio: 0.8, seed: 42 });
}

// Everything downstream uses the PREDICTED category, never the hidden label.
export function analyse(rows, model, { goalTarget = 300000, savingsTarget = 0.2 } = {}) {
  const enriched = rows.map((t) => {
    const p = predictNB(model, t.description);
    return { ...t, category: p.label, confidence: p.confidence };
  });
  const flags = detectAnomalies(enriched);
  for (const t of enriched) {
    const f = flags.get(t.id);
    if (f) t.anomaly = f;
  }
  const months = monthList();
  const income = months.map(() => 0);
  const spend = months.map(() => 0);
  const cats = [...new Set(enriched.filter((t) => t.type === 'expense').map((t) => t.category))];
  const byCat = Object.fromEntries(cats.map((c) => [c, months.map(() => 0)]));
  const byCatClean = Object.fromEntries(cats.map((c) => [c, months.map(() => 0)]));
  let needs = 0, wants = 0;
  for (const t of enriched) {
    const mi = months.indexOf(t.date.slice(0, 7));
    if (mi < 0) continue;
    if (t.type === 'income') { income[mi] += t.amount; continue; }
    spend[mi] += t.amount;
    byCat[t.category][mi] += t.amount;
    if (!t.anomaly) byCatClean[t.category][mi] += t.amount;
    if (BUCKET[t.category] === 'needs') needs += t.amount;
    else wants += t.amount;
  }
  const totalIncome = income.reduce((a, b) => a + b, 0);
  const totalSpend = spend.reduce((a, b) => a + b, 0);
  const forecast = forecastByCategory(byCatClean); // one-off anomalies excluded from the trend
  const budget = budget503020({ income: totalIncome, needs, wants });
  const rate = savingsRate(totalIncome, totalSpend, savingsTarget);
  const subs = detectSubscriptions(enriched);
  const overspend = overspendMonths(months, income, spend);
  const anomalies = enriched.filter((t) => t.anomaly);
  const monthlySavings = (totalIncome - totalSpend) / months.length;
  const goal = savingsGoal({ target: goalTarget, saved: Math.max(0, totalIncome - totalSpend), monthlySavings });
  const insights = buildInsights({ budget, rate, subs, overspend, anomalies, forecast });
  const note = coachNote({ budget, rate, subs, forecast, goal, insights });
  const catTotals = cats.map((c) => ({ category: c, total: byCat[c].reduce((a, b) => a + b, 0) })).sort((a, b) => b.total - a.total);
  return { enriched, months, income, spend, byCat, catTotals, totalIncome, totalSpend, forecast, budget, rate, subs, overspend, anomalies, goal, insights, note };
}
