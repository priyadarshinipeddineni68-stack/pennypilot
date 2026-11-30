import { useEffect, useMemo, useState } from 'react';
import { LayoutDashboard, ReceiptText, Target, Moon, Sun, Plane, CalendarRange, Cpu } from 'lucide-react';
import { transactions as baseRows, monthList } from './data/transactions.js';
import { trainModel, analyse } from './ml/pipeline.js';
import { SkeletonPage } from './components/ui.jsx';
import { monthLabel, pct } from './components/format.js';
import Dashboard from './pages/Dashboard.jsx';
import Transactions from './pages/Transactions.jsx';
import Goals from './pages/Goals.jsx';

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
};

const PAGES = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, title: 'Dashboard', sub: 'Your money over the last 12 months, read by the model.' },
  { id: 'transactions', label: 'Transactions', icon: ReceiptText, title: 'Transactions', sub: 'Every row auto-categorised by Naive Bayes, with anomaly flags.' },
  { id: 'goals', label: 'Goals & Insights', icon: Target, title: 'Goals and Insights', sub: 'Savings goal, recurring payments, forecast and model quality.' },
];

export default function App() {
  const [page, setPage] = useState(() => store.get('pp.page', 'dashboard'));
  const [theme, setTheme] = useState(() => store.get('pp.theme', window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const [extra, setExtra] = useState(() => store.get('pp.extra', []));
  const [goalTarget, setGoalTarget] = useState(() => store.get('pp.goal', 300000));
  const [ready, setReady] = useState(false);
  const [trained, setTrained] = useState(null);

  useEffect(() => { document.documentElement.dataset.theme = theme; store.set('pp.theme', theme); }, [theme]);
  useEffect(() => { store.set('pp.page', page); window.scrollTo(0, 0); }, [page]);
  useEffect(() => { store.set('pp.extra', extra); }, [extra]);
  useEffect(() => { store.set('pp.goal', goalTarget); }, [goalTarget]);

  // Train once, off the first paint, so the skeleton shows while the model fits.
  useEffect(() => {
    const id = setTimeout(() => { setTrained(trainModel(baseRows)); setReady(true); }, 450);
    return () => clearTimeout(id);
  }, []);

  const data = useMemo(() => {
    if (!trained) return null;
    return analyse([...baseRows, ...extra], trained.model, { goalTarget });
  }, [trained, extra, goalTarget]);

  const months = monthList();
  const current = PAGES.find((p) => p.id === page) || PAGES[0];

  const nav = PAGES.map((p) => {
    const Icon = p.icon;
    return (
      <button key={p.id} className={`nav-btn ${page === p.id ? 'active' : ''}`} onClick={() => setPage(p.id)} aria-current={page === p.id ? 'page' : undefined}>
        <Icon size={18} /> <span>{p.label}</span>
      </button>
    );
  });

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Plane size={18} style={{ transform: 'rotate(-30deg)' }} /></div>
          <div><div className="brand-name">PennyPilot</div><div className="brand-sub">AI money co-pilot</div></div>
        </div>
        <div className="nav-label">Menu</div>
        {nav}
        <div className="sidebar-foot">
          <div className="model-pill">
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}><Cpu size={15} /><b>On-device models</b></div>
            {trained ? (
              <>Naive Bayes · <b className="num">{pct(trained.metrics.accuracy)}</b> test accuracy<br />on {trained.testSize} held-out rows</>
            ) : 'Training…'}
          </div>
          <button className="nav-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />} {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <h1>{current.title}</h1>
            <p>{current.sub}</p>
          </div>
          <div className="top-actions">
            <span className="chip"><CalendarRange size={14} /> {monthLabel(months[0], true)} – {monthLabel(months[months.length - 1], true)}</span>
            <button className="icon-btn" aria-label="Toggle theme" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </header>

        {!ready || !data ? <SkeletonPage /> : (
          <>
            {page === 'dashboard' && <Dashboard data={data} trained={trained} go={setPage} />}
            {page === 'transactions' && <Transactions data={data} model={trained.model} onAdd={(t) => setExtra((x) => [...x, t])} onClearAdded={() => setExtra([])} addedCount={extra.length} />}
            {page === 'goals' && <Goals data={data} trained={trained} goalTarget={goalTarget} setGoalTarget={setGoalTarget} />}
          </>
        )}
      </main>

      <nav className="mobile-nav">{nav}</nav>
    </div>
  );
}
