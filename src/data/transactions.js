// Synthetic bank statement for one user, 12 months (Dec 2025 – Nov 2026).
// Every value comes from a seeded PRNG (Mulberry32), so the data is identical on every run.
// `_label` is the true category: used ONLY to train and evaluate the classifier, never shown as truth.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const START_YEAR = 2025;
export const START_MONTH = 11; // 0-based: December
export const MONTHS = 12;

export const CATEGORIES = [
  'Income', 'Housing', 'Utilities', 'Subscriptions', 'Groceries', 'Dining',
  'Transport', 'Shopping', 'Health', 'Entertainment', 'Travel',
];

// 50/30/20 buckets
export const BUCKET = {
  Housing: 'needs', Utilities: 'needs', Groceries: 'needs', Transport: 'needs', Health: 'needs',
  Subscriptions: 'wants', Dining: 'wants', Shopping: 'wants', Entertainment: 'wants', Travel: 'wants',
};

export function monthKey(year, month) {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

export function monthList() {
  const out = [];
  for (let i = 0; i < MONTHS; i++) {
    const d = new Date(Date.UTC(START_YEAR, START_MONTH + i, 1));
    out.push(monthKey(d.getUTCFullYear(), d.getUTCMonth()));
  }
  return out;
}

const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

export function generateTransactions(seed = 20261130) {
  const rnd = mulberry32(seed);
  const r = (a, b) => a + rnd() * (b - a);
  const ri = (a, b) => Math.floor(r(a, b + 1));
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const num = (len = 4) => String(ri(10 ** (len - 1), 10 ** len - 1));
  const money = (x) => Math.round(x);
  const prefix = () => pick(['', '', '', 'POS ', 'UPI/', 'ECOM ']);

  const rows = [];
  const add = (y, m, day, description, amount, type, label) => {
    const dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const d = Math.min(Math.max(1, day), dim);
    rows.push({ date: `${monthKey(y, m)}-${String(d).padStart(2, '0')}`, description, amount: money(amount), type, _label: label });
  };

  for (let i = 0; i < MONTHS; i++) {
    const dt = new Date(Date.UTC(START_YEAR, START_MONTH + i, 1));
    const y = dt.getUTCFullYear();
    const m = dt.getUTCMonth();
    const overspend = i === 4 || i === 10; // Apr 2026 and Oct 2026 (festive)
    const boost = overspend ? 1.9 : 1;

    // Income
    add(y, m, 1, `NEFT CR-ACME TECHNOLOGIES PVT LTD-SALARY ${MON[m]}`, 85000, 'income', 'Income');
    if (m % 3 === 2) add(y, m, 28, `INT.PD SAVINGS ACCT ${num(6)}`, r(900, 1400), 'income', 'Income');
    if (rnd() < 0.3) add(y, m, ri(10, 25), `IMPS CR FREELANCE UPWORK ${num(6)}`, r(6000, 14000), 'income', 'Income');

    // Housing
    add(y, m, 2, `NEFT-RENT-R SHARMA-${MON[m]}`, 22000, 'expense', 'Housing');
    if (m % 3 === 0) add(y, m, ri(5, 10), `SOCIETY MAINT CHG Q${num(3)}`, 3600, 'expense', 'Housing');

    // Utilities
    add(y, m, ri(6, 9), `BESCOM ELEC BILL ${num(8)}`, r(1300, 2400), 'expense', 'Utilities');
    add(y, m, 10, `ACT FIBERNET ${num(6)} BLR`, 999, 'expense', 'Utilities');
    add(y, m, 14, `AIRTEL POSTPAID ${num(10)}`, 599, 'expense', 'Utilities');

    // Subscriptions
    add(y, m, 3, `CULTFIT GYM MEMBERSHIP ${num(5)}`, 1500, 'expense', 'Subscriptions');
    add(y, m, 5, `NETFLIX.COM ${num(5)} MUMBAI`, 649, 'expense', 'Subscriptions');
    add(y, m, 12, `SPOTIFY P${num(8)} SE`, 119, 'expense', 'Subscriptions');

    // Groceries
    for (let k = 0; k < ri(7, 9); k++) {
      const t = pick([
        () => [`BIGBASKET ORDER ${num(7)} BLR`, r(1200, 3200)],
        () => [`${prefix()}DMART AVENUE ${num(4)}`, r(900, 2800)],
        () => [`ZEPTO MARKETPLACE ${num(6)}`, r(250, 900)],
        () => [`BLINKIT*ORDER ${num(6)}`, r(200, 850)],
        () => [`AMAZON FRESH ${num(6)} BLR`, r(500, 1800)],
        () => [`UPI/RAMESH KIRANA STORES/${num(6)}`, r(150, 700)],
      ])();
      add(y, m, ri(1, 28), t[0], t[1], 'expense', 'Groceries');
    }

    // Dining / food delivery
    for (let k = 0; k < Math.round(ri(10, 13) * (overspend ? 1.4 : 1)); k++) {
      const t = pick([
        () => [`SWIGGY*ORDER ${num(4)} BLR`, r(250, 750)],
        () => [`ZOMATO ORDER ${num(6)}`, r(250, 800)],
        () => [`${prefix()}STARBUCKS ${num(4)} INDIRANAGAR`, r(300, 650)],
        () => [`PAYTM*DOMINOS PIZZA ${num(5)}`, r(400, 900)],
        () => [`${prefix()}CHAAYOS ${num(4)} KORAMANGALA`, r(150, 400)],
      ])();
      add(y, m, ri(1, 28), t[0], t[1] * (overspend ? 1.2 : 1), 'expense', 'Dining');
    }

    // Transport
    for (let k = 0; k < ri(12, 15); k++) {
      const t = pick([
        () => [`UBER *TRIP ${num(6)} BLR`, r(150, 650)],
        () => [`OLA CABS ${num(6)} BLR`, r(150, 600)],
        () => [`RAPIDO BIKE ${num(5)}`, r(60, 220)],
        () => [`UPI/RAJU AUTO/${num(6)}`, r(80, 250)],
        () => [`BMRCL METRO RECHARGE ${num(6)}`, pick([300, 500, 1000])],
      ])();
      add(y, m, ri(1, 28), t[0], t[1], 'expense', 'Transport');
    }
    for (let k = 0; k < 2; k++) add(y, m, ri(1, 28), `${prefix()}HPCL FUEL STN ${num(4)}`, r(1500, 2400), 'expense', 'Transport');

    // Shopping
    for (let k = 0; k < Math.round(ri(3, 5) * (overspend ? 1.6 : 1)); k++) {
      const t = pick([
        () => [`AMAZON IN*${num(9)}`, r(400, 3500)],
        () => [`FLIPKART PAYMENTS ${num(7)}`, r(500, 3500)],
        () => [`MYNTRA DESIGNS ${num(6)}`, r(800, 3200)],
        () => [`${prefix()}DECATHLON ${num(4)} BLR`, r(600, 3000)],
        () => [`IKEA INDIA ${num(6)}`, r(700, 3800)],
      ])();
      add(y, m, ri(1, 28), t[0], t[1] * (overspend ? boost * 0.75 : 1), 'expense', 'Shopping');
    }

    // Health
    for (let k = 0; k < ri(1, 2); k++) {
      const t = pick([
        () => [`${prefix()}APOLLO PHARMACY ${num(5)}`, r(200, 900)],
        () => [`PRACTO CONSULT ${num(6)}`, r(500, 1000)],
        () => [`MEDPLUS ${num(4)} HSR`, r(150, 700)],
      ])();
      add(y, m, ri(1, 28), t[0], t[1], 'expense', 'Health');
    }

    // Entertainment
    for (let k = 0; k < ri(1, 3); k++) {
      const t = pick([
        () => [`PAYTM*BOOKMYSHOW ${num(6)}`, r(300, 900)],
        () => [`PVR CINEMAS ${num(4)} BLR`, r(350, 1000)],
        () => [`STEAM GAMES ${num(8)}`, r(400, 1200)],
      ])();
      add(y, m, ri(1, 28), t[0], t[1], 'expense', 'Entertainment');
    }

    // Travel (a few months)
    if (i === 3 || i === 7 || i === 10) {
      add(y, m, ri(5, 20), `INDIGO 6E ${num(6)} PNR`, r(4500, 7500), 'expense', 'Travel');
      add(y, m, ri(5, 20), `MAKEMYTRIP HOTEL ${num(7)}`, r(3500, 6500), 'expense', 'Travel');
    }

    // Ambiguous rows: person-to-person UPI and wallet payments look the same across categories.
    for (let k = 0; k < ri(2, 4); k++) {
      const label = pick(['Groceries', 'Dining', 'Transport', 'Shopping']);
      const desc = rnd() < 0.6
        ? `UPI/${pick(['SURESH K', 'MANJU S', 'ANIL KUMAR', 'PRIYA R', 'MOHAN DAS'])}/${num(6)}`
        : `AMAZON PAY*${num(8)}`;
      add(y, m, ri(1, 28), desc, r(150, 1200), 'expense', label);
    }

    // Unusual one-off bills
    if (i === 5) add(y, m, 8, `BESCOM ELEC BILL ${num(8)} ARREARS`, 9800, 'expense', 'Utilities');
    if (i === 6) add(y, m, 17, `MANIPAL HOSPITAL IP BILL ${num(6)}`, 38500, 'expense', 'Health');
    if (i === 8) add(y, m, 22, `GOMECHANIC CAR REPAIR ${num(5)}`, 24000, 'expense', 'Transport');
    if (i === 10) add(y, m, 19, `CROMA ELECTRONICS LAPTOP ${num(6)}`, 72000, 'expense', 'Shopping');
  }

  rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return rows.map((t, idx) => ({ id: `T${String(idx + 1).padStart(4, '0')}`, ...t }));
}

export const transactions = generateTransactions();
