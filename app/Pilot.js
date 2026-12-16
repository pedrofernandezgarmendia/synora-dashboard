'use client';
import { useEffect, useMemo, useState } from 'react';
import { Head, Stat } from './sections1';
import { BarChart, Legend } from './Charts';
import { usd, pct } from './fmt';

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const ANDEAN = ['Ecuador', 'Peru', 'Colombia'];

async function get(path) {
  const r = await fetch(`${URL_}/rest/v1/${path}`, { headers: { apikey: KEY } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

export default function Pilot() {
  const [state, setState] = useState({ loading: true });
  const [country, setCountry] = useState('All');
  const [broker, setBroker] = useState('All');

  useEffect(() => {
    if (!URL_ || !KEY) { setState({ error: 'Supabase is not configured for this deployment.' }); return; }
    Promise.all([
      get('brokerages?select=id,name,country,size_tier'),
      get('claims?select=brokerage_id,submitted_at,handled_by,processing_hours,status,cost_to_process&line=eq.health&limit=10000'),
    ]).then(([b, c]) => setState({ brokers: b, claims: c })).catch((e) => setState({ error: String(e.message || e) }));
  }, []);

  const view = useMemo(() => {
    if (!state.claims) return null;
    const bmap = Object.fromEntries(state.brokers.map((b) => [b.id, b]));
    const pool = state.brokers.filter((b) => ANDEAN.includes(b.country) && (country === 'All' || b.country === country));
    const ids = new Set(pool.filter((b) => broker === 'All' || String(b.id) === broker).map((b) => b.id));
    const rows = state.claims.filter((c) => ids.has(c.brokerage_id));
    const ai = rows.filter((r) => r.handled_by === 'ai_agent');
    const hu = rows.filter((r) => r.handled_by !== 'ai_agent');
    const avg = (a, k) => (a.length ? a.reduce((s, r) => s + Number(r[k]), 0) / a.length : 0);
    const ok = (a) => (a.length ? a.filter((r) => r.status === 'approved' || r.status === 'appealed_won').length / a.length : 0);
    const hCost = avg(hu, 'cost_to_process'), aCost = avg(ai, 'cost_to_process');
    const hH = avg(hu, 'processing_hours'), aH = avg(ai, 'processing_hours');
    const savings = ai.length * Math.max(0, hCost - aCost);
    const monthsSet = [...new Set(rows.map((r) => r.submitted_at.slice(0, 7)))].sort();
    const byM = (arr) => monthsSet.map((m) => arr.filter((r) => r.submitted_at.startsWith(m)).length);
    const shareM = monthsSet.map((m) => { const a = rows.filter((r) => r.submitted_at.startsWith(m)); return a.length ? a.filter((r) => r.handled_by === 'ai_agent').length / a.length : 0; });
    const board = pool.filter((b) => ids.has(b.id)).map((b) => {
      const r = rows.filter((x) => x.brokerage_id === b.id);
      const a = r.filter((x) => x.handled_by === 'ai_agent');
      const h = r.filter((x) => x.handled_by !== 'ai_agent');
      return { ...b, n: r.length, share: r.length ? a.length / r.length : 0, aH: avg(a, 'processing_hours'), hH: avg(h, 'processing_hours'), sav: a.length * Math.max(0, avg(h, 'cost_to_process') - avg(a, 'cost_to_process')) };
    }).sort((x, y) => y.share - x.share);
    return { pool, rows, ai, hu, hCost, aCost, hH, aH, savings, okA: ok(ai), okH: ok(hu), monthsSet, aiM: byM(ai), huM: byM(hu), shareM, board, bmap };
  }, [state, country, broker]);

  const mLabel = (m) => { const [y, mo] = m.split('-'); return new Date(+y, +mo - 1, 1).toLocaleString('en-US', { month: 'short' }) + ' ' + y.slice(2); };

  return (
    <>
      <Head eyebrow="Pilot simulation" title="What the agent would report to a broker, on synthetic health claims">
        Illustrative simulation, not pilot results. The brokerages and claims below are synthetic and were generated for the demo. Today the real status is: first call held with the pilot brokerage; the data agreement and a 50-claim baseline are next.
      </Head>
      <div className="row" style={{ marginBottom: 14 }}>
        <span className="tag open">Synthetic data</span>
        <span className="note" style={{ marginTop: 0 }}>Source: {state.claims ? 'Supabase, live (health claims only; Andean brokerages)' : state.error ? 'unavailable' : 'loading…'}</span>
        <span className="spacer" />
        <select value={country} onChange={(e) => { setCountry(e.target.value); setBroker('All'); }} aria-label="Country">
          <option value="All">All Andean countries</option>{ANDEAN.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={broker} onChange={(e) => setBroker(e.target.value)} aria-label="Brokerage">
          <option value="All">All brokerages</option>
          {view && view.pool.map((b) => <option key={b.id} value={String(b.id)}>{b.name}</option>)}
        </select>
      </div>

      {state.loading && !state.claims && <div className="card">Loading synthetic claims…</div>}
      {state.error && <div className="card">The simulation data could not be loaded ({state.error}). The rest of the dashboard is unaffected.</div>}

      {view && view.rows.length === 0 && <div className="card">No claims match these filters.</div>}
      {view && view.rows.length > 0 && (
        <>
          <div className="grid g4">
            <div className="card"><Stat label="Files prepared by the agent" value={pct(view.ai.length / view.rows.length)} accent desc={`${view.ai.length} of ${view.rows.length} health claims`} /></div>
            <div className="card"><Stat label="Time to complete file" value={`${view.aH.toFixed(0)} h`} desc={`vs ${view.hH.toFixed(0)} h by staff (${pct(1 - view.aH / view.hH)} faster)`} /></div>
            <div className="card"><Stat label="Cost per file" value={usd(view.aCost, 2)} desc={`vs ${usd(view.hCost, 2)} by staff`} /></div>
            <div className="card"><Stat label="Simulated savings" value={usd(view.savings)} desc={`paid in full or on appeal: ${pct(view.okA)} agent vs ${pct(view.okH)} staff`} /></div>
          </div>
          <div className="grid g2 mt">
            <div className="card">
              <h3>Health claims a month, agent vs staff</h3>
              <Legend items={[{ name: 'Prepared by agent', color: 'var(--s1)' }, { name: 'Prepared by staff', color: 'var(--s4)' }]} />
              <BarChart stacked labels={view.monthsSet.map(mLabel)} series={[{ name: 'Agent', color: 'var(--s1)', values: view.aiM }, { name: 'Staff', color: 'var(--s4)', values: view.huM }]} labelEvery={view.monthsSet.length > 8 ? 2 : 1} />
            </div>
            <div className="card">
              <h3>Share of files prepared by the agent</h3>
              <Legend items={[{ name: 'Agent share', color: 'var(--s3)' }]} />
              <BarChart labels={view.monthsSet.map(mLabel)} series={[{ name: 'Agent share', color: 'var(--s3)', values: view.shareM.map((v) => Math.round(v * 100)) }]} yFmt={(v) => `${v}%`} labelEvery={view.monthsSet.length > 8 ? 2 : 1} />
            </div>
          </div>
          <div className="card mt table-scroll">
            <h3>Brokerage leaderboard (synthetic)</h3>
            <table className="mt">
              <thead><tr><th>Brokerage</th><th>Country</th><th className="r">Health claims</th><th className="r">Agent share</th><th className="r">Hours, agent</th><th className="r">Hours, staff</th><th className="r">Savings</th></tr></thead>
              <tbody>{view.board.map((b) => (
                <tr key={b.id}><td>{b.name}</td><td>{b.country}</td><td className="r">{b.n}</td><td className="r">{pct(b.share)}</td><td className="r">{b.aH.toFixed(1)}</td><td className="r">{b.hH.toFixed(1)}</td><td className="r">{usd(b.sav)}</td></tr>
              ))}</tbody>
            </table>
            <p className="note">“Paid” is the insurer’s decision, not the agent’s: the agent prepares the file, a person approves it, and the insurer decides coverage. In the real pilot these numbers come from the timed baseline and live claims.</p>
          </div>
        </>
      )}
    </>
  );
}
