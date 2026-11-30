import { useState } from 'react';
import { inr, inrShort, monthLabel, catColor, pct } from './format.js';

function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

// ---------- Income vs spend line chart ----------
export function IncomeSpendChart({ months, income, spend }) {
  const [hover, setHover] = useState(null);
  const W = 720, H = 260, L = 48, R = 12, T = 14, B = 28;
  const max = niceMax(Math.max(...income, ...spend) * 1.05);
  const x = (i) => L + (i * (W - L - R)) / (months.length - 1);
  const y = (v) => T + (1 - v / max) * (H - T - B);
  const path = (arr) => arr.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const area = (arr) => `${path(arr)} L${x(arr.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  return (
    <div className="chart-wrap" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Income versus spend by month">
        <defs>
          <linearGradient id="gInc" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--income)" stopOpacity="0.22" />
            <stop offset="1" stopColor="var(--income)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="gSp" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--spend)" stopOpacity="0.28" />
            <stop offset="1" stopColor="var(--spend)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line className="grid-line" x1={L} x2={W - R} y1={y(t)} y2={y(t)} />
            <text className="axis-text" x={L - 8} y={y(t) + 4} textAnchor="end">{inrShort(t)}</text>
          </g>
        ))}
        {months.map((m, i) => (
          <text key={m} className="axis-text" x={x(i)} y={H - 6} textAnchor="middle">{monthLabel(m)}</text>
        ))}
        <path d={area(income)} fill="url(#gInc)" />
        <path d={area(spend)} fill="url(#gSp)" />
        <path d={path(income)} fill="none" stroke="var(--income)" strokeWidth="2.5" strokeLinejoin="round" />
        <path d={path(spend)} fill="none" stroke="var(--spend)" strokeWidth="2.5" strokeLinejoin="round" />
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="var(--text-3)" strokeDasharray="3 3" />}
        {months.map((m, i) => (
          <g key={m}>
            {spend[i] > income[i] && <circle cx={x(i)} cy={y(spend[i])} r="9" fill="var(--bad)" opacity="0.18" />}
            <circle cx={x(i)} cy={y(income[i])} r={hover === i ? 5 : 3} fill="var(--surface)" stroke="var(--income)" strokeWidth="2" />
            <circle cx={x(i)} cy={y(spend[i])} r={hover === i ? 5 : 3} fill="var(--surface)" stroke={spend[i] > income[i] ? 'var(--bad)' : 'var(--spend)'} strokeWidth="2" />
            <rect x={x(i) - (W - L - R) / (months.length - 1) / 2} y={T} width={(W - L - R) / (months.length - 1)} height={H - T - B} fill="transparent" onMouseEnter={() => setHover(i)} />
          </g>
        ))}
      </svg>
      {hover !== null && (
        <div className="tooltip" style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(Math.max(income[hover], spend[hover])) / H) * 100}%` }}>
          <b>{monthLabel(months[hover], true)}</b>
          <div className="t-row"><span className="dot" style={{ background: 'var(--income)' }} /> Income {inr(income[hover])}</div>
          <div className="t-row"><span className="dot" style={{ background: 'var(--spend)' }} /> Spend {inr(spend[hover])}</div>
          <div className="t-row">Net {inr(income[hover] - spend[hover])}</div>
        </div>
      )}
    </div>
  );
}

// ---------- Category donut ----------
export function Donut({ data, size = 180 }) {
  const [active, setActive] = useState(null);
  const total = data.reduce((s, d) => s + d.total, 0);
  const r = 70, c = 2 * Math.PI * r;
  let acc = 0;
  const shown = active ? data.find((d) => d.category === active) : null;
  return (
    <div className="donut-layout">
      <svg viewBox="0 0 180 180" width={size} height={size} role="img" aria-label="Spend by category">
        <circle cx="90" cy="90" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="22" />
        {data.map((d) => {
          const len = (d.total / total) * c;
          const el = (
            <circle key={d.category} cx="90" cy="90" r={r} fill="none" stroke={catColor(d.category)}
              strokeWidth={active === d.category ? 26 : 22} strokeDasharray={`${Math.max(0, len - 2)} ${c}`}
              strokeDashoffset={-acc} transform="rotate(-90 90 90)" opacity={active && active !== d.category ? 0.3 : 1}
              style={{ transition: 'all .2s', cursor: 'pointer' }}
              onMouseEnter={() => setActive(d.category)} onMouseLeave={() => setActive(null)} />
          );
          acc += len;
          return el;
        })}
        <text x="90" y="84" textAnchor="middle" fontSize="11" fill="var(--text-3)" fontWeight="600">{shown ? shown.category : 'Total spend'}</text>
        <text x="90" y="104" textAnchor="middle" fontSize="17" fill="var(--text)" fontWeight="700" fontFamily="var(--mono)">{inrShort(shown ? shown.total : total)}</text>
      </svg>
      <div className="donut-legend">
        {data.map((d) => (
          <div key={d.category} className={`lg-row ${active && active !== d.category ? 'dim' : ''}`}
            onMouseEnter={() => setActive(d.category)} onMouseLeave={() => setActive(null)}>
            <span className="dot" style={{ background: catColor(d.category) }} />
            <span>{d.category}</span>
            <span className="num">{inrShort(d.total)}</span>
            <span className="lg-pct num">{pct(d.total / total, 0)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- 50/30/20 bars ----------
export function BudgetBars({ budget }) {
  const rows = [
    { key: 'needs', label: 'Needs', hint: 'Rent, bills, groceries, transport, health', color: 'var(--info)' },
    { key: 'wants', label: 'Wants', hint: 'Dining, shopping, subscriptions, fun, travel', color: 'var(--spend)' },
    { key: 'savings', label: 'Savings', hint: 'What is left of income', color: 'var(--income)' },
  ];
  return (
    <div>
      {rows.map((r) => {
        const v = budget.ratios[r.key];
        const t = budget.targets[r.key];
        const ok = r.key === 'savings' ? v >= t : v <= t;
        const scale = 0.7; // bar width represents 0–70% of income
        return (
          <div className="budget-row" key={r.key}>
            <div className="budget-top">
              <div><b>{r.label}</b> <small>{r.hint}</small></div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span className="num" style={{ fontWeight: 700 }}>{pct(v)}</span>
                <span className={`badge ${ok ? 'b-good' : 'b-bad'}`}>{ok ? 'On target' : r.key === 'savings' ? 'Below' : 'Over'}</span>
              </div>
            </div>
            <div className="bar">
              <div className="bar-fill" style={{ width: `${Math.min(100, (Math.max(0, v) / scale) * 100)}%`, background: r.color }} />
              <div className="bar-target" data-label={`${t * 100}%`} style={{ left: `${(t / scale) * 100}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------- Forecast chart: history bars + forecast bar with error whisker ----------
export function ForecastChart({ months, history, next, error, fitted, intercept, slope }) {
  const [hover, setHover] = useState(null);
  const W = 720, H = 260, L = 48, R = 12, T = 14, B = 28;
  const n = history.length;
  const max = niceMax(Math.max(...history, next + error) * 1.08);
  const slot = (W - L - R) / (n + 1);
  const bw = slot * 0.58;
  const cx = (i) => L + slot * i + slot / 2;
  const y = (v) => T + (1 - Math.max(0, v) / max) * (H - T - B);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const labels = [...months.map((m) => monthLabel(m)), 'Next'];
  const vals = [...history, next];
  return (
    <div className="chart-wrap" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Monthly spend with forecast">
        <defs>
          <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="var(--accent-soft)" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--accent)" strokeWidth="2" />
          </pattern>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line className="grid-line" x1={L} x2={W - R} y1={y(t)} y2={y(t)} />
            <text className="axis-text" x={L - 8} y={y(t) + 4} textAnchor="end">{inrShort(t)}</text>
          </g>
        ))}
        {vals.map((v, i) => {
          const isF = i === n;
          return (
            <g key={i} onMouseEnter={() => setHover(i)}>
              <rect x={cx(i) - bw / 2} y={y(v)} width={bw} height={Math.max(0, y(0) - y(v))} rx="6"
                fill={isF ? 'url(#hatch)' : 'var(--spend)'} opacity={isF ? 1 : hover === i ? 1 : 0.55}
                stroke={isF ? 'var(--accent)' : 'none'} strokeWidth="1.5" strokeDasharray={isF ? '4 3' : ''} />
              <text className="axis-text" x={cx(i)} y={H - 6} textAnchor="middle" style={isF ? { fill: 'var(--accent)', fontWeight: 700 } : {}}>{labels[i]}</text>
              <rect x={cx(i) - slot / 2} y={T} width={slot} height={H - T - B} fill="transparent" />
            </g>
          );
        })}
        {/* error whisker */}
        <line x1={cx(n)} x2={cx(n)} y1={y(next + error)} y2={y(next - error)} stroke="var(--text)" strokeWidth="1.5" />
        <line x1={cx(n) - 8} x2={cx(n) + 8} y1={y(next + error)} y2={y(next + error)} stroke="var(--text)" strokeWidth="1.5" />
        <line x1={cx(n) - 8} x2={cx(n) + 8} y1={y(next - error)} y2={y(next - error)} stroke="var(--text)" strokeWidth="1.5" />
        {/* trend line */}
        {fitted && (
          <line x1={cx(0)} y1={y(intercept)} x2={cx(n)} y2={y(intercept + slope * n)} stroke="var(--accent-2)" strokeWidth="2" strokeDasharray="6 5" />
        )}
      </svg>
      {hover !== null && (
        <div className="tooltip" style={{ left: `${(cx(hover) / W) * 100}%`, top: `${(y(vals[hover]) / H) * 100}%` }}>
          {hover === n ? <><b>Forecast</b><div>{inr(next)} ± {inr(error)}</div></> : <><b>{monthLabel(months[hover], true)}</b><div>{inr(vals[hover])}</div></>}
        </div>
      )}
    </div>
  );
}

// ---------- Progress ring ----------
export function Ring({ value, size = 160, label }) {
  const r = 64, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 160 160" width={size} height={size} role="img" aria-label={label}>
      <defs>
        <linearGradient id="ringG" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#7c5cff" /><stop offset="1" stopColor="#4f46e5" />
        </linearGradient>
      </defs>
      <circle cx="80" cy="80" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="14" />
      <circle cx="80" cy="80" r={r} fill="none" stroke="url(#ringG)" strokeWidth="14" strokeLinecap="round"
        strokeDasharray={`${c * Math.min(1, value)} ${c}`} transform="rotate(-90 80 80)" style={{ transition: 'stroke-dasharray .8s ease' }} />
      <text x="80" y="80" textAnchor="middle" fontSize="26" fontWeight="800" fill="var(--text)" fontFamily="var(--mono)">{Math.round(value * 100)}%</text>
      <text x="80" y="100" textAnchor="middle" fontSize="11" fill="var(--text-3)" fontWeight="600">{label}</text>
    </svg>
  );
}
