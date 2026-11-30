import { useMemo, useState } from 'react';
import { Search, AlertTriangle, ChevronLeft, ChevronRight, Plus, Wand2, SearchX, RotateCcw } from 'lucide-react';
import { Card, CatTag, Confidence, Empty } from '../components/ui.jsx';
import { inr, monthLabel } from '../components/format.js';
import { predictNB } from '../ml/naiveBayes.js';

const PAGE = 15;

function AddForm({ model, onAdd, addedCount, onClearAdded }) {
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState('2026-11-28');
  const [type, setType] = useState('expense');
  const pred = useMemo(() => (desc.trim() ? predictNB(model, desc) : null), [desc, model]);
  const valid = desc.trim() && Number(amount) > 0 && date >= '2025-12-01' && date <= '2026-11-30';
  const submit = (e) => {
    e.preventDefault();
    if (!valid) return;
    onAdd({ id: `U${Date.now()}`, date, description: desc.trim().toUpperCase(), amount: Math.round(Number(amount)), type });
    setDesc(''); setAmount('');
  };
  return (
    <Card title="Add transaction" sub="The category is predicted live as you type the description"
      right={addedCount > 0 && <button className="btn btn-ghost" onClick={onClearAdded}><RotateCcw size={14} /> Remove {addedCount} added</button>}>
      <form className="form-grid" onSubmit={submit}>
        <div className="field"><label htmlFor="f-desc">Description</label>
          <input id="f-desc" className="input" placeholder="e.g. SWIGGY*ORDER 8823 BLR" value={desc} onChange={(e) => setDesc(e.target.value)} autoComplete="off" /></div>
        <div className="field"><label htmlFor="f-amt">Amount (₹)</label>
          <input id="f-amt" className="input num" type="number" min="1" placeholder="450" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
        <div className="field"><label htmlFor="f-date">Date</label>
          <input id="f-date" className="input" type="date" min="2025-12-01" max="2026-11-30" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="field"><label htmlFor="f-type">Type</label>
          <select id="f-type" className="select" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="expense">Expense</option><option value="income">Income</option>
          </select></div>
        <button className="btn btn-primary" type="submit" disabled={!valid}><Plus size={16} /> Add</button>
      </form>
      <div className="live-pred" aria-live="polite">
        <Wand2 size={16} color="var(--accent)" />
        {pred ? (
          <>
            <span>Predicted category:</span> <CatTag c={pred.label} /> <Confidence v={pred.confidence} />
            {pred.knownTokens === 0 && <span className="badge b-warn">No known words yet: using prior only</span>}
            <span className="prob-chips">
              {pred.probs.slice(1, 3).map((p) => <span key={p.label} className="badge b-muted">{p.label} {(p.p * 100).toFixed(1)}%</span>)}
            </span>
          </>
        ) : <span style={{ color: 'var(--text-2)' }}>Start typing a description to see the model's guess.</span>}
      </div>
    </Card>
  );
}

export default function Transactions({ data, model, onAdd, addedCount, onClearAdded }) {
  const { enriched, months, catTotals } = data;
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [month, setMonth] = useState('all');
  const [onlyFlags, setOnlyFlags] = useState(false);
  const [page, setPage] = useState(0);

  const cats = useMemo(() => ['Income', ...catTotals.map((c) => c.category)], [catTotals]);
  const rows = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return enriched
      .filter((t) => (cat === 'all' || t.category === cat)
        && (month === 'all' || t.date.startsWith(month))
        && (!onlyFlags || t.anomaly)
        && (!qq || t.description.toLowerCase().includes(qq)))
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id)));
  }, [enriched, q, cat, month, onlyFlags]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const p = Math.min(page, pages - 1);
  const view = rows.slice(p * PAGE, p * PAGE + PAGE);
  const reset = (fn) => (e) => { fn(e.target.type === 'checkbox' ? e.target.checked : e.target.value); setPage(0); };

  return (
    <>
      <AddForm model={model} onAdd={onAdd} addedCount={addedCount} onClearAdded={onClearAdded} />
      <Card className="mt" title="All transactions" sub={`${rows.length} of ${enriched.length} rows`}>
        <div className="toolbar">
          <div className="search"><Search size={16} /><input className="input" placeholder="Search description…" value={q} onChange={reset(setQ)} aria-label="Search description" /></div>
          <select className="select" value={cat} onChange={reset(setCat)} aria-label="Category filter">
            <option value="all">All categories</option>
            {cats.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="select" value={month} onChange={reset(setMonth)} aria-label="Month filter">
            <option value="all">All months</option>
            {months.map((m) => <option key={m} value={m}>{monthLabel(m, true)}</option>)}
          </select>
          <label className="btn btn-ghost" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={onlyFlags} onChange={reset(setOnlyFlags)} /> Anomalies only
          </label>
        </div>
        {view.length === 0 ? (
          <Empty title="No transactions match" icon={SearchX}>Try a different search, category or month.</Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Description</th><th>Predicted category</th><th>Confidence</th><th>Flags</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead>
              <tbody>
                {view.map((t) => (
                  <tr key={t.id} className={t.anomaly ? 'is-anomaly' : ''}>
                    <td className="num" style={{ fontSize: 12, color: 'var(--text-2)' }}>{t.date}</td>
                    <td><span className="desc">{t.description}</span>{t.id.startsWith('U') && <span className="badge b-info" style={{ marginLeft: 8 }}>Added</span>}
                      {t.anomaly && <div style={{ fontSize: 12, color: 'var(--bad)', marginTop: 4 }}>{t.anomaly.reason}</div>}</td>
                    <td><CatTag c={t.category} /></td>
                    <td><Confidence v={t.confidence} /></td>
                    <td>
                      {t.anomaly && <span className="badge b-bad"><AlertTriangle size={12} /> Unusual · z {t.anomaly.z.toFixed(1)}</span>}
                      {!t.anomaly && t.confidence < 0.6 && <span className="badge b-warn">Low confidence</span>}
                    </td>
                    <td style={{ textAlign: 'right' }} className={`num ${t.type === 'income' ? 'amt-in' : 'amt-out'}`}>{t.type === 'income' ? '+' : '−'}{inr(t.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="pager">
          <span>Page {p + 1} of {pages}</span>
          <div className="pager-btns">
            <button className="icon-btn" disabled={p === 0} onClick={() => setPage(p - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
            <button className="icon-btn" disabled={p >= pages - 1} onClick={() => setPage(p + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
          </div>
        </div>
      </Card>
    </>
  );
}
