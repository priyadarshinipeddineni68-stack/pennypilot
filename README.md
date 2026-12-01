# PennyPilot

**Live demo:** https://pennypilot-ivory.vercel.app
**Source:** https://github.com/priyadarshinipeddineni68-stack/pennypilot

AI-powered personal finance dashboard. Frontend only: Vite + React 18 + lucide-react. No backend, no database, no API keys, no chart library. All data is generated in the browser from a seeded PRNG (Mulberry32), and all ML runs in plain JavaScript.

- **Naive Bayes** classifier auto-categorises bank descriptions (93.9% accuracy on 131 held-out rows).
- **Linear regression** forecasts next month's spend per category (₹70,562 ± ₹7,037).
- **Z-score** anomaly detection flags unusual bills with a plain-words reason (4 flagged).
- **Rules**: 50/30/20 budget, subscription detection, savings-rate goal, and a templated "money coach" note.

## Screens

- **Dashboard** — KPI cards (income, spend, savings rate, forecast next month), income-vs-spend chart with overspend months ringed in red, category donut, 50/30/20 budget bars, money-coach note and a traceable insights list.
- **Transactions** — searchable table with category and month filters, pagination, anomaly badges, and an "Add transaction" form that predicts the category live as you type.
- **Goals and Insights** — editable savings goal with progress ring and "months to reach it", detected subscriptions with total yearly cost, spend-forecast chart with error whisker, and the model-metrics card (overall accuracy, per-category accuracy, train/test split).

## Run

Needs Node 18+ (tested on Node 24).

```powershell
npm install
```

```powershell
npm run dev
```

Open the URL Vite prints (default http://localhost:5173).

## Test

```powershell
npm test
```

Runs `node --test` on `tests/naiveBayes.test.js`, `tests/forecast.test.js` and `tests/insights.test.js` (15 tests).

## Build and deploy

```powershell
npm run build
```

This writes a static site to `dist/`. `vite.config.js` uses `base: './'`, so `dist/` works from any path.

The live demo at https://pennypilot-ivory.vercel.app is deployed on Vercel from this repo.

- **Vercel (used for the live demo)**: `npx vercel --prod`, or import the repo on vercel.com (framework preset "Vite", build `npm run build`, output `dist`).
- **Netlify**: drag the `dist/` folder onto app.netlify.com/drop, or connect the repo with build command `npm run build` and publish directory `dist`.
- **GitHub Pages**: push `dist/` to a `gh-pages` branch (for example with `npx gh-pages -d dist`).
- **Local preview of the build**: `npm run preview`.

## Regenerate the numbers in the docs

```powershell
npm run report
```

Runs `scripts/metrics.mjs`, which prints every metric quoted in `PROJECT_REPORT.md` and `DEMO_SCRIPT.md` as JSON. The data is seeded, so the output is identical on every run.

## Project layout

```
src/
  data/transactions.js   seeded synthetic statement (657 rows, Dec 2025 – Nov 2026)
  ml/naiveBayes.js       multinomial Naive Bayes: train, predict, split, evaluate
  ml/forecast.js         least-squares regression, per-category forecast, back-test
  ml/anomaly.js          leave-one-out z-score per category
  ml/insights.js         50/30/20, subscriptions, savings rate, goal, coach note
  ml/pipeline.js         glue: data -> model -> anomalies -> forecast -> rules
  components/            SVG charts (line, donut, bars, forecast, ring) and UI parts
  pages/                 Dashboard, Transactions, Goals
tests/                   node:test suites
scripts/metrics.mjs      prints the numbers used in the docs
```
