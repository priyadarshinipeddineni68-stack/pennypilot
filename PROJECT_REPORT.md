# PennyPilot: Project Report

AI for Finance assignment. All numbers below come from running `node scripts/metrics.mjs` and `npm test` on this code.

## 1. Problem

A bank statement is a list of cryptic strings such as `SWIGGY*ORDER 8823 BLR`. People do not know where their money goes, whether they are saving enough, which bills repeat every month, or when a bill is unusual. Doing this by hand every month is slow, so most people never do it.

PennyPilot reads a statement, labels each row, finds patterns and problems, and explains them in plain words, all inside the browser.

## 2. Architecture

```
seeded PRNG (Mulberry32)
   └─ src/data/transactions.js   657 rows, 12 months, hidden true label (_label)
        └─ src/ml/pipeline.js
             ├─ naiveBayes.js    80/20 split → train → evaluate → predict category + confidence
             ├─ anomaly.js       z-score per predicted category → flag + reason
             ├─ forecast.js      monthly totals per category (anomalies removed) → OLS → next month ± RMSE
             └─ insights.js      50/30/20, subscriptions, savings rate, goal → insights → coach note
                  └─ React UI: Dashboard · Transactions · Goals and Insights (hand-written SVG charts)
```

- Frontend only: Vite + React 18 + lucide-react. No backend, database, API keys or chart library.
- Everything downstream of the classifier uses the **predicted** category. The hidden `_label` is used only to train and to score the model.
- User-added transactions and theme are kept in `localStorage`.

## 3. AI components

| Component | Technique | Trained or hand-set | Decides or explains |
|---|---|---|---|
| Category classifier | Multinomial Naive Bayes on word tokens, Laplace smoothing (α = 1), softmax confidence | Trained on 526 labelled rows (80%) | Decides each row's category |
| Spend forecast | Ordinary least squares, one line per category on 12 monthly totals; error = regression RMSE | Fitted on the data | Decides the forecast number and its error band |
| Anomaly detection | Leave-one-out z-score per category, flag at z ≥ 3.5 (min 10 rows) | Hand-set threshold, statistics from data | Decides the flag; explains it in words |
| 50/30/20 check | Fixed rules on shares of income | Hand-set | Explains |
| Subscription detection | Same merchant key, amount CV ≤ 0.1, median gap 25–35 days, ≥ 3 payments | Hand-set | Decides what is recurring; explains yearly cost |
| Savings rate and goal | Rate = (income − spend) / income; months = remaining / average monthly saving | Hand-set | Explains |
| Money coach | Template filled from the computed insights ("Rule-based note") | Hand-set | Explains |

## 4. Features

- **Dashboard**: KPI cards (Total income, Total spend, Savings rate, Forecast next month), Income vs spend 12-month chart with overspend months ringed in red, Spend by category donut, 50/30/20 budget bars, Money coach note, Insights list with traceable codes.
- **Transactions**: search, category and month filters, "Anomalies only" toggle, pagination (15 per page), predicted category, confidence bar, "Unusual" and "Low confidence" badges, and an "Add transaction" form that predicts the category live as you type.
- **Goals and Insights**: editable savings goal with progress ring and "Months to reach it", detected subscriptions with "Total yearly cost", spend forecast chart (total or per category) with error whisker and back-test, and the **Model metrics** card ("Test accuracy", "Correct", "Train / test split" 526 / 131, and a per-category table with "Accuracy (recall)", "Precision", "F1" and "Test rows").
- Dark and light theme with CSS variables, sidebar navigation (bottom bar on phones), skeleton loading and empty states.

## 5. Benefits

- No manual tagging: 123 of 131 unseen rows were labelled correctly.
- Every flag and tip carries a code (for example `BUD_WANTS_OVER`) and a detail line, so a user or marker can trace it to the rule that produced it.
- Private by design: nothing leaves the browser.
- Runs anywhere as a static site.

## 6. Measured results

Data: 657 transactions, Dec 2025 – Nov 2026. Train / test split 526 / 131 (80% / 20%). Vocabulary 123 words.

**Classifier: 93.9% test accuracy (123 / 131).**

| Category | Accuracy (recall) | Precision | F1 | Test rows |
|---|---|---|---|---|
| Dining | 96.8% | 100.0% | 0.98 | 31 |
| Entertainment | 100.0% | 100.0% | 1.00 | 4 |
| Groceries | 100.0% | 84.8% | 0.92 | 28 |
| Health | 100.0% | 100.0% | 1.00 | 1 |
| Housing | 100.0% | 100.0% | 1.00 | 2 |
| Income | 100.0% | 100.0% | 1.00 | 3 |
| Shopping | 75.0% | 75.0% | 0.75 | 12 |
| Subscriptions | 100.0% | 100.0% | 1.00 | 5 |
| Transport | 94.3% | 100.0% | 0.97 | 35 |
| Travel | 0.0% | 0.0% | 0.00 | 2 |
| Utilities | 100.0% | 100.0% | 1.00 | 8 |

The 8 errors: 5 `AMAZON PAY*…` wallet payments (all predicted Groceries), 2 `INDIGO 6E … PNR` flights (predicted Shopping, because the model saw too few Travel rows in training), and 1 person-to-person `UPI/ANIL KUMAR/…` payment. These descriptions are genuinely ambiguous: the text alone does not say what was bought.

**Money summary (12 months):** income ₹10,76,856, spend ₹9,54,189, savings rate 11.4% (goal 20%). 50/30/20 split: needs 56.3%, wants 32.3%, savings 11.4%. Spend exceeded income in Jun 2026 (by ₹18,283) and Oct 2026 (by ₹75,489).

**Forecast:** next month ₹70,562 ± ₹7,037 (last month ₹60,565). Back-test (fit on the first 11 months, predict month 12): predicted ₹74,072 vs actual ₹60,565, an error of 22.3%. The rising trend flagged is Shopping (+₹278 per month). R² per category is low (0.00–0.21 apart from fixed subscriptions at 1.00), which means most categories have no strong trend; the forecast is close to the recent average.

**Anomalies (4 flagged, all 4 planted one-off bills, no false flags):**

| Date | Description | Amount | Category | z |
|---|---|---|---|---|
| 2026-05-08 | BESCOM ELEC BILL … ARREARS | ₹9,800 | Utilities | 16.9 |
| 2026-06-17 | MANIPAL HOSPITAL IP BILL … | ₹38,500 | Health | 167.2 |
| 2026-08-22 | GOMECHANIC CAR REPAIR … | ₹24,000 | Transport | 41.1 |
| 2026-10-19 | CROMA ELECTRONICS LAPTOP … | ₹72,000 | Shopping | 47.5 |

**Subscriptions (6 found, ₹3,10,392 a year):** RENT ₹2,64,000, CULTFIT ₹18,000, ACT ₹11,988, NETFLIX ₹7,788, AIRTEL ₹7,188, SPOTIFY ₹1,428. The variable electricity bill is correctly not counted.

**Savings goal (₹3,00,000):** saved ₹1,22,667 (41%), remaining ₹1,77,333, average saving ₹10,222 a month, 18 months to reach it.

**Tests:** 15 / 15 pass (`npm test`), including held-out accuracy above 85% and a perfect linear series (1000 + 250t) forecasting exactly 4000 with zero error.

## 7. Limitations

The transaction descriptions are generated from merchant templates (for example `SWIGGY*ORDER <number> BLR`), so the 93.9% accuracy is measured on synthetic text. Real bank statements are messier: truncated merchant names, bank-specific codes, new merchants and many more person-to-person UPI payments. Accuracy on a real statement would be lower. Even on this synthetic data the weakest category is Travel, with 0.0% accuracy (recall) and an F1 of 0.00: both of its 2 test rows (`INDIGO 6E … PNR`) were labelled Shopping, because Travel has only 6 rows in the whole dataset and the model saw too few of them in training. The next weakest is Shopping at 75.0% accuracy (F1 0.75).

- **Synthetic data.** The statement is generated from templates, so descriptions are cleaner than real bank text and the accuracy is likely higher than on real data.
- **Single user.** One salary, one city, one spending pattern. Nothing is learnt across users.
- **No bank integration.** No account linking, file import or live feed; new rows are typed in by hand.
- Small classes (Travel has 6 rows in total) are learnt poorly.
- Linear regression on 12 points cannot capture seasonality; the 22.3% back-test error shows this.
- Z-score assumes roughly bell-shaped amounts; categories mixing very different bills (for example fuel and metro rides) can hide smaller anomalies.
- Subscription detection also catches rent, because rent is monthly and fixed. That is correct as a "recurring payment" but not a cancellable subscription.

## 8. Future work

- CSV / PDF statement import, and Account Aggregator integration for Indian banks.
- Let the user correct a category and retrain on the fly (active learning).
- Add amount and merchant-history features, or a small logistic regression, to fix wallet and UPI ambiguity.
- Seasonal forecasting (month-of-year effects) once more than a year of data exists.
- Budget alerts and goal reminders.

## 9. Conclusion

PennyPilot shows that useful personal-finance AI does not need a server or a large model. A 123-word Naive Bayes model labels 93.9% of unseen rows correctly, a straight-line fit gives a forecast with an honest error band, a z-score finds all four planted one-off bills with no false alarms, and simple traceable rules turn the numbers into advice. Everything runs in the browser and every number in this report can be reproduced with one command.
