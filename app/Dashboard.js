'use client';
import { useEffect, useState } from 'react';
import { Overview, Demand, Market, GoToMarket } from './sections1';
import { Product, Economics, Financials } from './sections2';
import { PlanTeam, Diligence, Sources } from './sections3';
import Pilot from './Pilot';

const TABS = [
  ['overview', 'Summary', Overview],
  ['demand', 'Demand', Demand],
  ['market', 'Market', Market],
  ['gtm', 'Go-to-market', GoToMarket],
  ['product', 'Product & rivals', Product],
  ['economics', 'Business model', Economics],
  ['financials', 'Financials & ask', Financials],
  ['plan', 'Plan & team', PlanTeam],
  ['diligence', 'Diligence', Diligence],
  ['pilot', 'Pilot demo', Pilot],
  ['sources', 'Sources', Sources],
];

export default function Dashboard() {
  const [tab, setTab] = useState('overview');
  useEffect(() => {
    const read = () => {
      const h = window.location.hash.replace('#', '');
      if (TABS.some((t) => t[0] === h)) setTab(h);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const go = (id) => {
    setTab(id);
    try { window.history.replaceState(null, '', `#${id}`); } catch (e) {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const Current = TABS.find((t) => t[0] === tab)[2];
  return (
    <>
      <header className="top">
        <div className="wrap">
          <div className="brand">
            <div className="logo" />
            <h1>Synora</h1>
            <span className="sub">The AI claims desk for insurance in Latin America · investor dashboard</span>
            <div className="badges">
              <span className="pill solid">Pre-seed 2026</span>
              <span className="pill">IE Venture Lab · New York</span>
            </div>
          </div>
          <nav className="tabs" role="tablist" aria-label="Dashboard sections">
            {TABS.map(([id, label]) => (
              <button key={id} className="tab" role="tab" aria-selected={tab === id} onClick={() => go(id)}>{label}</button>
            ))}
          </nav>
        </div>
      </header>
      <main>
        <div className="wrap">
          <Current go={go} />
        </div>
      </main>
      <footer className="wrap foot">
        Synora is a placeholder name. Figures marked * are estimates or projections from our three-scenario model on the team’s price list; nothing here is an actual result.
        Company figures for Handle, Segura, LISA and others are theirs, not ours. The pilot simulation uses synthetic data.
      </footer>
    </>
  );
}
