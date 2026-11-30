# PennyPilot: 2-minute demo script

Before you start: `npm run dev`, open the app, Dashboard page, dark mode. Clear any added rows ("Remove N added" on Transactions) so the numbers match.

| Time | Screen | Do | Say |
|---|---|---|---|
| 0:00–0:15 | Dashboard | Point at the sidebar and the **Dec 2025 – Nov 2026** chip | "This is PennyPilot, an AI money co-pilot. It reads one year of bank transactions, 657 rows, and everything runs in the browser. No server, no API keys." |
| 0:15–0:35 | Dashboard, KPI cards | Point at each card | "**Total income** ₹10,76,856, **Total spend** ₹9,54,189, so the **Savings rate** is 11.4%, marked **Below goal** against a 20% target. **Forecast next month** is ₹70,562, plus or minus ₹7,037, from a linear regression." |
| 0:35–0:50 | **Income vs spend** chart, **Spend by category** donut | Hover June and October | "The red rings are months where spend beat income: June, because of a hospital bill, and October, with a laptop and festive shopping. The donut uses categories the model predicted, not hand labels." |
| 0:50–1:05 | **50/30/20 budget**, **Money coach** | Point at the **Rule-based note** badge | "Needs are 56.3%, wants 32.3%, savings 11.4%. The **Money coach** note is a template filled from these numbers. It says the ₹3,00,000 goal is 18 months away. Each item under **Insights** has a code, like BUD_WANTS_OVER, so you can trace it to its rule." |
| 1:05–1:30 | Transactions | Click **Transactions**. In **Add transaction**, type `UBER TRIP 4411 BLR` | "Every row is categorised by a Naive Bayes classifier. Watch the **Predicted category** change as I type: Transport, 99% confidence." Then tick **Anomalies only**: "Four unusual bills are flagged, for example the ₹72,000 laptop, which is 32.4 times a usual Shopping payment, z equals 47.5." |
| 1:30–1:50 | Goals & Insights | Click **Goals & Insights** | "**Savings goal**: 41% saved, **Months to reach it** 18. **Detected subscriptions** finds 6 recurring payments, **Total yearly cost** ₹3,10,392. The **Spend forecast** chart shows the trend, the hatched forecast bar and its error whisker. The back-test was off by 22.3%, so we show the error honestly." |
| 1:50–2:00 | **Model metrics** card | Point at **Test accuracy** | "On 131 rows the model never saw, accuracy is 93.9%, 123 of 131. The misses are wallet and UPI payments that even a person could not label from the text. Thank you." |
