// Ordinary least squares linear regression on monthly totals, plain JS.

export function linearRegression(xs, ys) {
  const n = xs.length;
  if (n === 0) return { slope: 0, intercept: 0, r2: 0 };
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  const slope = sxx === 0 ? 0 : sxy / sxx;
  const intercept = my - slope * mx;
  const r2 = syy === 0 ? 1 : (sxy * sxy) / (sxx * syy);
  return { slope, intercept, r2 };
}

// Fit y = a + b*t on t = 0..n-1 and predict t = n.
// Error estimate = standard error of the regression (RMSE with n-2 degrees of freedom).
export function forecastSeries(ys) {
  const n = ys.length;
  const xs = ys.map((_, i) => i);
  const { slope, intercept, r2 } = linearRegression(xs, ys);
  const fitted = xs.map((x) => intercept + slope * x);
  const sse = ys.reduce((s, y, i) => s + (y - fitted[i]) ** 2, 0);
  const rmse = n > 2 ? Math.sqrt(sse / (n - 2)) : 0;
  const next = Math.max(0, intercept + slope * n);
  return { next, slope, intercept, r2, rmse, fitted };
}

// Walk-forward check: fit on the first n-1 points, predict the last one.
export function backtestLast(ys) {
  if (ys.length < 3) return { predicted: 0, actual: ys[ys.length - 1] || 0, absError: 0 };
  const f = forecastSeries(ys.slice(0, -1));
  const actual = ys[ys.length - 1];
  return { predicted: f.next, actual, absError: Math.abs(f.next - actual) };
}

// monthly: { [category]: number[] } aligned to the same months.
export function forecastByCategory(monthly) {
  const perCategory = Object.entries(monthly).map(([category, history]) => {
    const f = forecastSeries(history);
    const bt = backtestLast(history);
    return { category, history, ...f, backtest: bt };
  });
  perCategory.sort((a, b) => b.next - a.next);
  const next = perCategory.reduce((s, c) => s + c.next, 0);
  // Independent errors add in quadrature.
  const error = Math.sqrt(perCategory.reduce((s, c) => s + c.rmse ** 2, 0));
  const btPred = perCategory.reduce((s, c) => s + c.backtest.predicted, 0);
  const btActual = perCategory.reduce((s, c) => s + c.backtest.actual, 0);
  return {
    perCategory,
    total: { next, error },
    backtest: { predicted: btPred, actual: btActual, absError: Math.abs(btPred - btActual), pctError: btActual ? Math.abs(btPred - btActual) / btActual : 0 },
  };
}
