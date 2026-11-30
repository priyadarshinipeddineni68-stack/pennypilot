import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tokenize, trainNB, predictNB, trainTestSplit, trainAndEvaluate } from '../src/ml/naiveBayes.js';
import { transactions } from '../src/data/transactions.js';

test('tokenize drops digits, punctuation and 1-letter tokens', () => {
  assert.deepEqual(tokenize('SWIGGY*ORDER 8823 BLR'), ['swiggy', 'order', 'blr']);
});

test('classifier learns a toy vocabulary and returns a confidence in (0,1]', () => {
  const m = trainNB(['swiggy order', 'zomato order', 'uber trip', 'ola cabs trip'], ['Dining', 'Dining', 'Transport', 'Transport']);
  const p = predictNB(m, 'SWIGGY*ORDER 1234');
  assert.equal(p.label, 'Dining');
  assert.ok(p.confidence > 0.5 && p.confidence <= 1);
  const total = p.probs.reduce((s, x) => s + x.p, 0);
  assert.ok(Math.abs(total - 1) < 1e-9);
});

test('train/test split is 80/20, disjoint and deterministic', () => {
  const a = trainTestSplit(100, 0.8, 7);
  const b = trainTestSplit(100, 0.8, 7);
  assert.equal(a.train.length, 80);
  assert.equal(a.test.length, 20);
  assert.deepEqual(a, b);
  const s = new Set(a.train);
  assert.ok(a.test.every((i) => !s.has(i)));
});

test('held-out accuracy on the synthetic statement is above 85%', () => {
  const { metrics, testSize } = trainAndEvaluate(transactions);
  assert.ok(testSize > 100);
  assert.ok(metrics.accuracy > 0.85, `accuracy ${metrics.accuracy}`);
  assert.ok(metrics.perCategory.length >= 8);
});
