// Multinomial Naive Bayes text classifier, plain JS.
// Features: bag of lowercase alphabetic tokens (length >= 2) from the bank description.
// Smoothing: Laplace (add-alpha). Confidence: softmax over class log-scores.
import { mulberry32 } from '../data/transactions.js';

export function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((t) => t.length >= 2);
}

export function trainNB(docs, labels, alpha = 1) {
  const classes = [...new Set(labels)].sort();
  const docCount = {};
  const tokenCounts = {};
  const totals = {};
  const vocab = new Set();
  for (const c of classes) { docCount[c] = 0; tokenCounts[c] = {}; totals[c] = 0; }
  docs.forEach((doc, i) => {
    const c = labels[i];
    docCount[c]++;
    for (const tok of tokenize(doc)) {
      vocab.add(tok);
      tokenCounts[c][tok] = (tokenCounts[c][tok] || 0) + 1;
      totals[c]++;
    }
  });
  const logPrior = {};
  for (const c of classes) logPrior[c] = Math.log(docCount[c] / docs.length);
  return { classes, logPrior, tokenCounts, totals, vocabSize: vocab.size, vocab, alpha, nDocs: docs.length };
}

export function predictNB(model, text) {
  const toks = tokenize(text).filter((t) => model.vocab.has(t));
  const V = model.vocabSize;
  const a = model.alpha;
  const scores = model.classes.map((c) => {
    let s = model.logPrior[c];
    const denom = Math.log(model.totals[c] + a * V);
    for (const t of toks) s += Math.log((model.tokenCounts[c][t] || 0) + a) - denom;
    return { label: c, score: s };
  });
  const max = Math.max(...scores.map((s) => s.score));
  const exps = scores.map((s) => Math.exp(s.score - max));
  const sum = exps.reduce((x, y) => x + y, 0);
  const probs = scores
    .map((s, i) => ({ label: s.label, p: exps[i] / sum }))
    .sort((x, y) => y.p - x.p);
  return { label: probs[0].label, confidence: probs[0].p, probs, knownTokens: toks.length };
}

// Deterministic shuffled split of indices.
export function trainTestSplit(n, trainRatio = 0.8, seed = 42) {
  const rnd = mulberry32(seed);
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const cut = Math.round(n * trainRatio);
  return { train: idx.slice(0, cut), test: idx.slice(cut) };
}

export function evaluateNB(model, docs, labels) {
  const classes = [...new Set([...model.classes, ...labels])].sort();
  const stats = {};
  for (const c of classes) stats[c] = { tp: 0, fp: 0, fn: 0, support: 0 };
  let correct = 0;
  const errors = [];
  docs.forEach((doc, i) => {
    const pred = predictNB(model, doc).label;
    const truth = labels[i];
    stats[truth].support++;
    if (pred === truth) { correct++; stats[truth].tp++; }
    else { stats[pred].fp++; stats[truth].fn++; errors.push({ doc, truth, pred }); }
  });
  const perCategory = classes
    .filter((c) => stats[c].support > 0)
    .map((c) => {
      const { tp, fp, fn, support } = stats[c];
      const precision = tp + fp ? tp / (tp + fp) : 0;
      const recall = tp + fn ? tp / (tp + fn) : 0;
      const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
      return { category: c, precision, recall, f1, support };
    });
  return { accuracy: docs.length ? correct / docs.length : 0, correct, total: docs.length, perCategory, errors };
}

// Convenience: split -> train -> evaluate on labelled transactions.
export function trainAndEvaluate(rows, { trainRatio = 0.8, seed = 42 } = {}) {
  const { train, test } = trainTestSplit(rows.length, trainRatio, seed);
  const model = trainNB(train.map((i) => rows[i].description), train.map((i) => rows[i]._label));
  const metrics = evaluateNB(model, test.map((i) => rows[i].description), test.map((i) => rows[i]._label));
  return { model, metrics, trainSize: train.length, testSize: test.length, testIds: new Set(test.map((i) => rows[i].id)) };
}
