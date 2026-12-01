# PennyPilot

**Live demo:** https://pennypilot-ivory.vercel.app
**Source:** https://github.com/priyadarshinipeddineni68-stack/pennypilot

AI-powered personal finance dashboard. Frontend only: Vite + React 18 + lucide-react. All data is generated in the browser from a seeded PRNG and all ML runs in plain JavaScript — no backend, no API keys, no chart library.

- **Naive Bayes** classifier auto-categorises bank descriptions (93.9% accuracy on 131 held-out rows).
- **Linear regression** forecasts next month's spend per category (₹70,562 ± ₹7,037).
- **Z-score** anomaly detection flags unusual bills with a plain-words reason (4 flagged).
- **Rule-based insights**: 50/30/20 budget, subscription detection, savings-rate goal, and a templated "money coach" note.

## Run

Needs Node 18+.

```powershell
npm install
```

```powershell
npm run dev
```

Open the URL Vite prints (default http://localhost:5173).

## Test and build

```powershell
npm test
```

```powershell
npm run build
```

`npm test` runs 15 `node --test` cases across the ML and rules modules. `npm run build` writes a static site to `dist/`.

## Project layout

```
src/
  data/transactions.js   seeded synthetic statement (657 rows, Dec 2025 – Nov 2026)
  ml/naiveBayes.js       multinomial Naive Bayes
  ml/forecast.js         least-squares regression and per-category forecast
  ml/anomaly.js          leave-one-out z-score per category
  ml/insights.js         50/30/20, subscriptions, savings rate, goal, coach note
  ml/pipeline.js         glue: data -> model -> anomalies -> forecast -> rules
  components/            hand-written SVG charts and UI parts
  pages/                 Dashboard, Transactions, Goals
tests/                   node:test suites
scripts/metrics.mjs      prints every number quoted in the docs (npm run report)
```

See `PROJECT_REPORT.md` for the full write-up and `DEMO_SCRIPT.md` for the 2-minute demo.
