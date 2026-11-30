import { test } from 'node:test';
import assert from 'node:assert/strict';
import { budget503020, detectSubscriptions, savingsRate, savingsGoal, merchantKey, coachNote, buildInsights } from '../src/ml/insights.js';
import { detectAnomalies } from '../src/ml/anomaly.js';

test('50/30/20 flags wants over 30% and savings under 20%', () => {
  const b = budget503020({ income: 100000, needs: 45000, wants: 40000 });
  const codes = b.insights.map((i) => i.code);
  assert.ok(codes.includes('BUD_WANTS_OVER'));
  assert.ok(codes.includes('BUD_SAVINGS_UNDER'));
  assert.ok(!codes.includes('BUD_NEEDS_OVER'));
});

test('50/30/20 reports on track when all targets met', () => {
  const b = budget503020({ income: 100000, needs: 50000, wants: 25000 });
  assert.deepEqual(b.insights.map((i) => i.code), ['BUD_OK']);
});

test('subscription detection: monthly + same amount yes, irregular amount no', () => {
  const rows = [];
  for (let m = 1; m <= 6; m++) {
    const mm = String(m).padStart(2, '0');
    rows.push({ type: 'expense', date: `2026-${mm}-05`, description: `NETFLIX.COM ${m}23 MUMBAI`, amount: 649 });
    rows.push({ type: 'expense', date: `2026-${mm}-09`, description: `BESCOM ELEC BILL ${m}9`, amount: 800 + m * 300 });
  }
  const subs = detectSubscriptions(rows);
  assert.equal(subs.length, 1);
  assert.equal(subs[0].merchant, 'NETFLIX');
  assert.equal(Math.round(subs[0].yearlyCost), 649 * 12);
});

test('merchantKey strips payment-rail prefixes', () => {
  assert.equal(merchantKey('UPI/DMART AVENUE 1234'), 'DMART');
  assert.equal(merchantKey('NEFT-RENT-R SHARMA-JAN'), 'RENT');
});

test('savings rate and goal projection', () => {
  const r = savingsRate(100000, 90000, 0.2);
  assert.equal(r.met, false);
  assert.equal(r.insight.code, 'SAVE_RATE_MISSED');
  const g = savingsGoal({ target: 100000, saved: 40000, monthlySavings: 7000 });
  assert.equal(g.monthsToGoal, 9);
  assert.ok(Math.abs(g.progress - 0.4) < 1e-9);
});

test('anomaly detector flags a one-off bill with a plain-words reason', () => {
  const rows = Array.from({ length: 20 }, (_, i) => ({ id: `x${i}`, type: 'expense', category: 'Health', amount: 400 + (i % 5) * 50, date: '2026-01-01' }));
  rows.push({ id: 'big', type: 'expense', category: 'Health', amount: 38000, date: '2026-02-01' });
  const flags = detectAnomalies(rows);
  assert.equal(flags.size, 1);
  assert.ok(flags.get('big').reason.includes('usual Health payment'));
});

test('every insight is traceable and the coach note is built from them', () => {
  const budget = budget503020({ income: 100000, needs: 55000, wants: 35000 });
  const rate = savingsRate(100000, 90000);
  const insights = buildInsights({ budget, rate, subs: [], overspend: [], anomalies: [], forecast: null });
  for (const i of insights) assert.ok(i.code && i.label && i.detail);
  const note = coachNote({ budget, rate, subs: [], forecast: null, goal: null, insights });
  assert.match(note, /10\.0%/);
});
