// Prints every number used in the docs. Run: node scripts/metrics.mjs
import { transactions } from '../src/data/transactions.js';
import { trainModel, analyse } from '../src/ml/pipeline.js';
const r = (x) => Math.round(x);
const t = trainModel(transactions);
const a = analyse(transactions, t.model);
console.log(JSON.stringify({
  rows: transactions.length, train: t.trainSize, test: t.testSize, vocab: t.model.vocabSize,
  accuracy: +(t.metrics.accuracy * 100).toFixed(1), correct: t.metrics.correct,
  perCategory: t.metrics.perCategory.map((c) => [c.category, +(c.precision * 100).toFixed(1), +(c.recall * 100).toFixed(1), +c.f1.toFixed(2), c.support]),
  errors: t.metrics.errors.map((e) => `${e.doc} | ${e.truth} -> ${e.pred}`),
  income: r(a.totalIncome), spend: r(a.totalSpend), savingsRate: +(a.rate.rate * 100).toFixed(1),
  budget: Object.fromEntries(Object.entries(a.budget.ratios).map(([k, v]) => [k, +(v * 100).toFixed(1)])),
  forecastNext: r(a.forecast.total.next), forecastErr: r(a.forecast.total.error), lastMonthSpend: r(a.spend.at(-1)),
  backtest: { predicted: r(a.forecast.backtest.predicted), actual: r(a.forecast.backtest.actual), pct: +(a.forecast.backtest.pctError * 100).toFixed(1) },
  perCatForecast: a.forecast.perCategory.map((c) => [c.category, r(c.next), r(c.rmse), r(c.slope), +c.r2.toFixed(2)]),
  anomalies: a.anomalies.map((x) => [x.date, x.description, x.amount, x.category, +x.anomaly.z.toFixed(1), x.anomaly.reason]),
  subs: a.subs.map((s) => [s.merchant, r(s.avgAmount), r(s.yearlyCost)]), subsYearly: r(a.subs.reduce((s, x) => s + x.yearlyCost, 0)),
  goal: { saved: r(a.goal.saved), remaining: r(a.goal.remaining), monthly: r(a.goal.monthlySavings), months: a.goal.monthsToGoal, progress: +(a.goal.progress * 100).toFixed(0) },
  overspend: a.overspend.map((o) => [o.month, r(o.over)]),
  insights: a.insights.map((i) => [i.code, i.label, i.detail]), note: a.note,
  topCats: a.catTotals.map((c) => [c.category, r(c.total)]),
}, null, 1));
