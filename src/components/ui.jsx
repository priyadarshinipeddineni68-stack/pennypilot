import { AlertTriangle, CheckCircle2, Info, XCircle, Inbox } from 'lucide-react';
import { catColor } from './format.js';

export function Card({ title, sub, right, children, className = '', style }) {
  return (
    <section className={`card ${className}`} style={style}>
      {(title || right) && (
        <div className="card-h">
          <div>{title && <h3>{title}</h3>}{sub && <p>{sub}</p>}</div>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

export function Skeleton({ h = 16, w = '100%', style }) {
  return <div className="sk" style={{ height: h, width: w, ...style }} />;
}

export function SkeletonPage() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="grid kpis">{[0, 1, 2, 3].map((i) => <div className="card" key={i}><Skeleton h={14} w="50%" /><Skeleton h={30} w="70%" style={{ margin: '16px 0 10px' }} /><Skeleton h={12} w="40%" /></div>)}</div>
      <div className="grid row-2 mt">
        <div className="card"><Skeleton h={16} w="30%" /><Skeleton h={230} style={{ marginTop: 18 }} /></div>
        <div className="card"><Skeleton h={16} w="40%" /><Skeleton h={230} style={{ marginTop: 18 }} /></div>
      </div>
    </div>
  );
}

export function Empty({ title, children, icon: Icon = Inbox }) {
  return (
    <div className="empty">
      <div className="empty-icon"><Icon size={24} /></div>
      <b>{title}</b>
      <div>{children}</div>
    </div>
  );
}

const SEV = {
  good: { cls: 'b-good', icon: CheckCircle2, color: 'var(--good)', bg: 'var(--good-soft)' },
  warn: { cls: 'b-warn', icon: AlertTriangle, color: 'var(--warn)', bg: 'var(--warn-soft)' },
  bad: { cls: 'b-bad', icon: XCircle, color: 'var(--bad)', bg: 'var(--bad-soft)' },
  info: { cls: 'b-info', icon: Info, color: 'var(--info)', bg: 'var(--info-soft)' },
};

export function InsightItem({ ins }) {
  const s = SEV[ins.severity] || SEV.info;
  const Icon = s.icon;
  return (
    <div className="insight">
      <div className="ins-icon" style={{ background: s.bg, color: s.color }}><Icon size={18} /></div>
      <div>
        <div className="ins-label">{ins.label} <span className="code">{ins.code}</span></div>
        <div className="ins-detail">{ins.detail}</div>
      </div>
    </div>
  );
}

export function CatTag({ c }) {
  return <span className="cat-tag"><span className="dot" style={{ background: catColor(c) }} />{c}</span>;
}

export function Confidence({ v }) {
  const cls = v >= 0.9 ? 'var(--accent)' : v >= 0.6 ? 'var(--warn)' : 'var(--bad)';
  return (
    <span className="conf" title={`Model confidence ${(v * 100).toFixed(1)}%`}>
      <span className="conf-bar"><i style={{ width: `${v * 100}%`, background: cls }} /></span>
      <span className="num" style={{ fontSize: 12 }}>{(v * 100).toFixed(0)}%</span>
    </span>
  );
}
