// Z-score anomaly detection per category.
// Each expense is compared with the OTHER expenses in its category (leave-one-out mean and std),
// so a single huge bill cannot hide itself by inflating the std.

export const Z_THRESHOLD = 3.5;

export function detectAnomalies(rows, { threshold = Z_THRESHOLD, minCount = 10, categoryKey = 'category' } = {}) {
  const groups = {};
  for (const t of rows) {
    if (t.type !== 'expense') continue;
    (groups[t[categoryKey]] ||= []).push(t);
  }
  const flags = new Map();
  for (const [cat, list] of Object.entries(groups)) {
    if (list.length < minCount) continue;
    const n = list.length;
    const sum = list.reduce((s, t) => s + t.amount, 0);
    const sumSq = list.reduce((s, t) => s + t.amount * t.amount, 0);
    for (const t of list) {
      const m = n - 1;
      const mean = (sum - t.amount) / m;
      const variance = Math.max(0, (sumSq - t.amount * t.amount) / m - mean * mean);
      const std = Math.sqrt(variance);
      if (std === 0) continue;
      const z = (t.amount - mean) / std;
      if (z >= threshold) {
        const ratio = t.amount / mean;
        flags.set(t.id, {
          z,
          mean,
          std,
          category: cat,
          reason: `${fmt(t.amount)} is ${ratio.toFixed(1)}× your usual ${cat} payment of ${fmt(mean)} (z = ${z.toFixed(1)}, compared with ${m} other ${cat} payments).`,
        });
      }
    }
  }
  return flags;
}

function fmt(x) {
  return '₹' + Math.round(x).toLocaleString('en-IN');
}
