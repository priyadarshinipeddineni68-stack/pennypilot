export const inr = (x) => '₹' + Math.round(x).toLocaleString('en-IN');
export const inrShort = (x) => {
  const a = Math.abs(x);
  if (a >= 1e5) return '₹' + (x / 1e5).toFixed(a >= 1e6 ? 1 : 2) + 'L';
  if (a >= 1e3) return '₹' + (x / 1e3).toFixed(0) + 'k';
  return '₹' + Math.round(x);
};
export const pct = (x, d = 1) => `${(x * 100).toFixed(d)}%`;

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthLabel = (key, withYear = false) => {
  const [y, m] = key.split('-').map(Number);
  return withYear ? `${MON[m - 1]} ${y}` : MON[m - 1];
};

export const CAT_COLORS = {
  Income: '#10b981',
  Housing: '#7c5cff',
  Utilities: '#3f83f8',
  Subscriptions: '#e74694',
  Groceries: '#0ea5a4',
  Dining: '#f59e0b',
  Transport: '#6366f1',
  Shopping: '#ec4899',
  Health: '#ef4444',
  Entertainment: '#a855f7',
  Travel: '#14b8a6',
};
export const catColor = (c) => CAT_COLORS[c] || '#8f8aab';
