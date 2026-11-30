// Rule-based insights. Pure functions: same input -> same output, no side effects.
// Every insight is { code, label, detail, severity } so it can be traced back to the rule that fired.

export const fmtINR = (x) => '₹' + Math.round(x).toLocaleString('en-IN');
export const pct = (x) => `${(x * 100).toFixed(1)}%`;

// ---------- 50/30/20 budget check ----------
export function budget503020({ income, needs, wants }) {
  const savings = income - needs - wants;
  const r = income > 0
    ? { needs: needs / income, wants: wants / income, savings: savings / income }
    : { needs: 0, wants: 0, savings: 0 };
  const insights = [];
  if (r.needs > 0.5) insights.push({ code: 'BUD_NEEDS_OVER', severity: 'warn', label: 'Needs above 50%', detail: `Needs take ${pct(r.needs)} of income (target 50%). Over by ${fmtINR(needs - 0.5 * income)}.` });
  if (r.wants > 0.3) insights.push({ code: 'BUD_WANTS_OVER', severity: 'warn', label: 'Wants above 30%', detail: `Wants take ${pct(r.wants)} of income (target 30%). Over by ${fmtINR(wants - 0.3 * income)}.` });
  if (r.savings < 0.2) insights.push({ code: 'BUD_SAVINGS_UNDER', severity: 'bad', label: 'Savings below 20%', detail: `You keep ${pct(r.savings)} of income (target 20%). Short by ${fmtINR(0.2 * income - savings)}.` });
  if (!insights.length) insights.push({ code: 'BUD_OK', severity: 'good', label: '50/30/20 on track', detail: `Needs ${pct(r.needs)}, wants ${pct(r.wants)}, savings ${pct(r.savings)}.` });
  return { income, needs, wants, savings, ratios: r, targets: { needs: 0.5, wants: 0.3, savings: 0.2 }, insights };
}

// ---------- Subscription detection ----------
const NOISE = new Set(['POS', 'UPI', 'ECOM', 'NEFT', 'IMPS', 'ACH', 'CR', 'DR', 'PAYTM', 'THE']);

export function merchantKey(description) {
  const toks = String(description).toUpperCase().split(/[^A-Z]+/).filter((t) => t.length >= 3 && !NOISE.has(t));
  return toks[0] || String(description).toUpperCase();
}

export function median(xs) {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const dayNum = (d) => Date.parse(d + 'T00:00:00Z') / 86400000;

// Same merchant, similar amount (coefficient of variation <= maxCv), roughly monthly (median gap 25–35 days).
export function detectSubscriptions(rows, { minCount = 3, maxCv = 0.1, minGap = 25, maxGap = 35 } = {}) {
  const groups = {};
  for (const t of rows) {
    if (t.type !== 'expense') continue;
    (groups[merchantKey(t.description)] ||= []).push(t);
  }
  const subs = [];
  for (const [merchant, list] of Object.entries(groups)) {
    if (list.length < minCount) continue;
    const sorted = [...list].sort((a, b) => (a.date < b.date ? -1 : 1));
    const amounts = sorted.map((t) => t.amount);
    const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const sd = Math.sqrt(amounts.reduce((s, a) => s + (a - mean) ** 2, 0) / amounts.length);
    const cv = mean ? sd / mean : 1;
    const gaps = [];
    for (let i = 1; i < sorted.length; i++) gaps.push(dayNum(sorted[i].date) - dayNum(sorted[i - 1].date));
    const gap = median(gaps);
    if (cv <= maxCv && gap >= minGap && gap <= maxGap) {
      subs.push({
        merchant,
        avgAmount: mean,
        count: sorted.length,
        cadenceDays: gap,
        yearlyCost: mean * Math.round(365 / gap),
        lastDate: sorted[sorted.length - 1].date,
        category: sorted[sorted.length - 1].category,
      });
    }
  }
  return subs.sort((a, b) => b.yearlyCost - a.yearlyCost);
}

// ---------- Savings rate ----------
export function savingsRate(income, spend, target = 0.2) {
  const rate = income > 0 ? (income - spend) / income : 0;
  const met = rate >= target;
  return {
    rate,
    target,
    met,
    insight: met
      ? { code: 'SAVE_RATE_MET', severity: 'good', label: 'Savings-rate goal met', detail: `Saving ${pct(rate)} of income vs a ${pct(target)} goal.` }
      : { code: 'SAVE_RATE_MISSED', severity: 'bad', label: 'Savings-rate goal missed', detail: `Saving ${pct(rate)} of income vs a ${pct(target)} goal. Gap: ${fmtINR((target - rate) * income)}.` },
  };
}

// ---------- Savings goal ----------
export function savingsGoal({ target, saved, monthlySavings }) {
  const remaining = Math.max(0, target - saved);
  const progress = target > 0 ? Math.min(1, saved / target) : 0;
  const monthsToGoal = remaining === 0 ? 0 : monthlySavings > 0 ? Math.ceil(remaining / monthlySavings) : Infinity;
  return { target, saved, remaining, progress, monthlySavings, monthsToGoal };
}

// ---------- Monthly overspend ----------
export function overspendMonths(months, incomeByMonth, spendByMonth) {
  return months.filter((m, i) => spendByMonth[i] > incomeByMonth[i]).map((m) => {
    const i = months.indexOf(m);
    return { month: m, income: incomeByMonth[i], spend: spendByMonth[i], over: spendByMonth[i] - incomeByMonth[i] };
  });
}

// ---------- Assemble all insights ----------
export function buildInsights({ budget, rate, subs, overspend, anomalies, forecast }) {
  const out = [...budget.insights, rate.insight];
  if (overspend.length) {
    out.push({ code: 'OVERSPEND_MONTHS', severity: 'warn', label: `Spent more than you earned in ${overspend.length} month${overspend.length > 1 ? 's' : ''}`, detail: overspend.map((o) => `${o.month}: over by ${fmtINR(o.over)}`).join('; ') + '.' });
  }
  if (subs.length) {
    const yearly = subs.reduce((s, x) => s + x.yearlyCost, 0);
    out.push({ code: 'SUBS_FOUND', severity: 'info', label: `${subs.length} recurring payments found`, detail: `Together about ${fmtINR(yearly)} a year: ${subs.map((s) => s.merchant).join(', ')}.` });
  }
  if (anomalies.length) {
    const top = [...anomalies].sort((a, b) => b.amount - a.amount)[0];
    out.push({ code: 'ANOMALY_FLAGGED', severity: 'warn', label: `${anomalies.length} unusual bill${anomalies.length > 1 ? 's' : ''} flagged`, detail: `Largest: "${top.description}" for ${fmtINR(top.amount)} on ${top.date}.` });
  }
  if (forecast) {
    const rising = forecast.perCategory.filter((c) => c.slope > 0).sort((a, b) => b.slope - a.slope)[0];
    if (rising) out.push({ code: 'FORECAST_RISING', severity: 'info', label: `${rising.category} trending up`, detail: `Rising by about ${fmtINR(rising.slope)} per month; forecast ${fmtINR(rising.next)} next month.` });
  }
  return out;
}

// ---------- Templated money-coach note ----------
export function coachNote({ budget, rate, subs, forecast, goal, insights }) {
  const has = (code) => insights.some((i) => i.code === code);
  const parts = [];
  parts.push(`Over the last 12 months you earned ${fmtINR(budget.income)} and kept ${pct(rate.rate)} of it.`);
  if (has('SAVE_RATE_MISSED')) parts.push(`That is below your ${pct(rate.target)} savings goal by ${fmtINR((rate.target - rate.rate) * budget.income)}.`);
  else parts.push(`That beats your ${pct(rate.target)} savings goal.`);
  if (has('BUD_WANTS_OVER')) parts.push(`Wants are ${pct(budget.ratios.wants)} of income, so that is the first place to trim.`);
  else if (has('BUD_NEEDS_OVER')) parts.push(`Needs are ${pct(budget.ratios.needs)} of income; rent and fixed bills are the main lever.`);
  if (subs.length) parts.push(`Your ${subs.length} recurring payments cost about ${fmtINR(subs.reduce((s, x) => s + x.yearlyCost, 0))} a year.`);
  if (has('ANOMALY_FLAGGED')) parts.push(`A few one-off bills pushed some months over budget; check the flagged rows.`);
  if (forecast) parts.push(`Next month's spend is forecast at ${fmtINR(forecast.total.next)} (± ${fmtINR(forecast.total.error)}).`);
  if (goal && Number.isFinite(goal.monthsToGoal) && goal.monthsToGoal > 0) parts.push(`At your current pace the ${fmtINR(goal.target)} goal is ${goal.monthsToGoal} months away.`);
  return parts.join(' ');
}
