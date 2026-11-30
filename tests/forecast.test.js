import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linearRegression, forecastSeries, forecastByCategory } from '../src/ml/forecast.js';

test('perfect linear series forecasts the next value exactly with zero error', () => {
  const ys = Array.from({ length: 12 }, (_, i) => 1000 + 250 * i);
  const f = forecastSeries(ys);
  assert.ok(Math.abs(f.next - 4000) < 1e-6);
  assert.ok(f.rmse < 1e-6);
  assert.ok(Math.abs(f.r2 - 1) < 1e-9);
});

test('least squares recovers slope and intercept', () => {
  const r = linearRegression([0, 1, 2, 3], [3, 5, 7, 9]);
  assert.ok(Math.abs(r.slope - 2) < 1e-9);
  assert.ok(Math.abs(r.intercept - 3) < 1e-9);
});

test('forecast never goes negative', () => {
  assert.equal(forecastSeries([500, 300, 100, 0]).next, 0);
});

test('category forecasts sum to the total', () => {
  const f = forecastByCategory({ A: [1, 2, 3, 4], B: [10, 10, 10, 10] });
  assert.ok(Math.abs(f.total.next - 15) < 1e-9);
});
