"use client";

import { useMemo, useState } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  ACCESS, ASK, CHAIN, COMPANY, COMPETITION, DATA_ROOM, FIRST_HIRE, FUNDS, GATE, HOW_STEPS, LOOP, MILESTONES, PATHS, PRODUCT, QA, RISKS, SOURCES, TEAM,
} from "@/lib/deck";
import { burnSchedule, fmtCompact, fmtUsd, pct, runwaySim, safeOwnership, safeReturn } from "@/lib/model";
import { Callout, Card, Section, Slider, Source, Stat, Tag } from "./ui";

const C = { teal: "#0f766e", slate: "#94a3b8", blue: "#1d4ed8", amber: "#b45309", rose: "#be123c", light: "#5eead4" };

/* ============================================================================================ */
export function FinancialsTab() {
  const [raise, setRaise] = useState(ASK.low);
  const [cap, setCap] = useState(ASK.capHigh);
  const [burnScale, setBurnScale] = useState(1);
  const [withRevenue, setWithRevenue] = useState(false);
  const [mapFee, setMapFee] = useState(20000);
  const [buildFee, setBuildFee] = useState(35000);
  const [runFee, setRunFee] = useState(5000);
  const [customers, setCustomers] = useState(3);
  const [recShare, setRecShare] = useState(0.67);
  const [dilution, setDilution] = useState(0.4);

  const plan = useMemo(() => {
    const burn = burnSchedule(24, 1);
    let cum = 0;
    return burn.map((b, i) => {
      cum += b;
      return { month: i + 1, burn: Math.round(b), cumulative: Math.round(cum) };
    });
  }, []);

  const sim = useMemo(
    () => runwaySim({ raise, burnScale, includeRevenue: withRevenue, mapFee, buildFee, runFee, customers, recurringShare: recShare, months: 24 }),
    [raise, burnScale, withRevenue, mapFee, buildFee, runFee, customers, recShare],
  );

  const own = safeOwnership(raise, cap);
  const exits = [20e6, 50e6, 100e6, 250e6, 500e6];
  const raises = [400000, 550000, 700000];
  const caps = [5e6, 6.5e6, 8e6];

  return (
    <>
      <Section title="Use of funds" />
      <div className="card table-card">
        <div className="table-wrap">
          <table className="data text-left">
            <thead><tr><th>Months</th><th>Burn a month</th><th>Spent by the end</th><th>What it buys</th></tr></thead>
            <tbody>
              {FUNDS.phases.map((p) => (
                <tr key={p.months}><td>{p.months}</td><td>{p.burn}</td><td>{p.spent}</td><td>{p.buys}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Source>{FUNDS.note} {ASK.lowText} {ASK.highText}</Source>

      <section className="grid">
        <Card title="Cumulative spend against the two raise sizes" sub="Plan burn, no revenue. Months 1–3 include about US$25K of one-off setup implied by the ~US$81K spent">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={plan} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis fontSize={12} tickFormatter={(v) => fmtCompact(v)} />
              <Tooltip formatter={(v: number) => fmtUsd(v)} labelFormatter={(m) => `Month ${m}`} />
              <ReferenceLine y={ASK.low} stroke={C.amber} strokeDasharray="4 4" label={{ value: "US$400K", fontSize: 11, fill: C.amber, position: "insideTopLeft" }} />
              <ReferenceLine y={ASK.high} stroke={C.rose} strokeDasharray="4 4" label={{ value: "US$700K", fontSize: 11, fill: C.rose, position: "insideTopLeft" }} />
              <Area type="monotone" dataKey="cumulative" name="Cumulative spend" stroke={C.teal} fill={C.teal} fillOpacity={0.15} strokeWidth={3} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Monthly burn by phase" sub="Midpoint of each phase's range">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={plan} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis fontSize={12} tickFormatter={(v) => fmtCompact(v)} />
              <Tooltip formatter={(v: number) => fmtUsd(v)} labelFormatter={(m) => `Month ${m}`} />
              <Bar dataKey="burn" name="Burn" fill={C.slate} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </section>

      <Section title="Runway simulator" />
      <section className="grid">
        <Card title="Inputs" sub="Defaults follow the deck: three paying customers by month 12, two recurring">
          <div className="sliders">
            <Slider label="Amount raised" value={raise} min={250000} max={900000} step={25000} onChange={setRaise} format={fmtCompact} />
            <Slider label="Burn versus plan" value={burnScale} min={0.7} max={1.4} step={0.05} onChange={setBurnScale} format={(v) => `${Math.round(v * 100)}%`} hint="100% = plan" />
            <label className="toggle"><input type="checkbox" checked={withRevenue} onChange={(e) => setWithRevenue(e.target.checked)} /> Include revenue (the deck's runway assumes none)</label>
            {withRevenue && (
              <>
                <Slider label="Paying customers signed over 24 months" value={customers} min={1} max={6} step={1} onChange={setCustomers} format={(v) => `${v}`} hint="Sign at months 3, 6, 10, 13, 16, 19" />
                <Slider label="Share that go recurring" value={recShare} min={0} max={1} step={0.05} onChange={setRecShare} format={(v) => pct(v)} />
                <Slider label="Map fee" value={mapFee} min={16000} max={24000} step={1000} onChange={setMapFee} format={fmtCompact} hint="Deck: US$16K–24K" />
                <Slider label="Build fee, per customer" value={buildFee} min={26000} max={60000} step={1000} onChange={setBuildFee} format={fmtCompact} hint="Brokers: US$26K–60K. Billed two months after signing" />
                <Slider label="Run fee, per month" value={runFee} min={3000} max={10000} step={500} onChange={setRunFee} format={fmtUsd} hint="Starts four months after signing" />
              </>
            )}
          </div>
        </Card>
        <Card title="Cash balance, 24 months" sub={sim.broke ? `Cash runs out in month ${sim.broke}` : "Cash lasts through month 24"}>
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={sim.rows} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis fontSize={12} tickFormatter={(v) => fmtCompact(v)} />
              <Tooltip formatter={(v: number) => fmtUsd(v)} labelFormatter={(m) => `Month ${m}`} />
              <Legend />
              <ReferenceLine y={0} stroke={C.rose} />
              <Area type="monotone" dataKey="cash" name="Cash balance" stroke={C.teal} fill={C.teal} fillOpacity={0.15} strokeWidth={3} />
              <Bar dataKey="revenue" name="Revenue" fill={C.light} />
              <Line type="monotone" dataKey="burn" name="Burn" stroke={C.amber} strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </Card>
      </section>
      <section className="kpis">
        <Stat label="Runway" value={sim.broke ? `${sim.broke - 1} months` : "24+ months"} note={`on ${fmtCompact(raise)} at ${Math.round(burnScale * 100)}% of planned burn`} />
        <Stat label="Cash at month 24" value={fmtCompact(sim.endCash)} note="can be negative" tone="neutral" />
        <Stat label="Revenue over 24 months" value={fmtCompact(sim.totalRevenue)} note={withRevenue ? "map + build + run fees" : "revenue excluded"} tone="neutral" />
        <Stat label="MRR at month 24" value={fmtCompact(sim.endMrr)} note={`${fmtCompact(sim.arr)} annualized`} tone="neutral" />
      </section>

      <Section title="SAFE and dilution" />
      <section className="grid">
        <Card title="What the investor owns" sub={`${ASK.instrument}: ownership = amount ÷ cap`}>
          <div className="sliders">
            <Slider label="Amount" value={raise} min={250000} max={900000} step={25000} onChange={setRaise} format={fmtCompact} />
            <Slider label="Valuation cap" value={cap} min={3e6} max={12e6} step={500000} onChange={setCap} format={fmtCompact} hint="Deck: US$5M–8M, under the US$10M Carta 2025 median for US$250K–1M SAFEs" />
          </div>
          <div className="mini-kpis">
            <div><span>Investors own</span><b>{pct(own, 1)}</b></div>
            <div><span>Founders keep</span><b>{pct(1 - own, 1)}</b></div>
            <div><span>Implied post-money</span><b>{fmtCompact(cap)}</b></div>
          </div>
        </Card>
        <Card title="Ownership sold, by amount and cap" sub="Darker means a larger stake sold">
          <div className="heat-wrap">
            <table className="heat">
              <thead><tr><th /> {caps.map((c) => <th key={c}>{fmtCompact(c)} cap</th>)}</tr></thead>
              <tbody>
                {raises.map((r) => (
                  <tr key={r}>
                    <th>{fmtCompact(r)}</th>
                    {caps.map((c) => {
                      const o = r / c;
                      return <td key={c} style={{ background: `rgba(15,118,110,${Math.min(0.85, o * 5)})` }}>{pct(o, 1)}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Source>Deck endpoints: 400/8,000 = 5% and 700/5,000 = 14%.</Source>
        </Card>
        <Card title="Investor return at different exits" sub="Stake after later dilution (seed, Series A, option pool) × exit value" wide>
          <Slider label="Dilution from later rounds and option pool" value={dilution} min={0.1} max={0.7} step={0.05} onChange={setDilution} format={(v) => pct(v)} hint="Assumption: not from the deck" />
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Exit value</th><th>Stake at exit</th><th>Proceeds</th><th>Multiple on the SAFE</th></tr></thead>
              <tbody>
                {exits.map((e) => {
                  const r = safeReturn(raise, cap, e, dilution);
                  return (
                    <tr key={e}>
                      <td>{fmtCompact(e)}</td>
                      <td>{pct(r.own * (1 - dilution), 1)}</td>
                      <td>{fmtCompact(r.proceeds)}</td>
                      <td className="strong">{r.multiple.toFixed(1)}x</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Source>Illustrative arithmetic only. It is not a forecast and the exit values are not predictions.</Source>
        </Card>
      </section>
    </>
  );
}

/* ============================================================================================ */
const mark = (b: boolean) => (b ? <span className="yes">●</span> : <span className="no">○</span>);

export function StrategyTab() {
  return (
    <>
      <Section title="The product" />
      <section className="grid">
        {PRODUCT.map((p, i) => (
          <Card key={p.title} title={p.title}>
            <p className="body">{p.text}</p>
            {i === 0 && <Source>Voice interviews cost US$0.11–0.15 a minute (ElevenLabs ~US$0.08 + language model + telephony).</Source>}
          </Card>
        ))}
      </section>

      <Section title="How it works, and what each step costs us" />
      <section className="grid4">
        {HOW_STEPS.map((s) => (
          <div key={s.step} className="card step">
            <h2>{s.step}</h2>
            <p className="body">{s.text}</p>
            <p className="step-cost">{s.costLabel}</p>
            <Source>{s.costNote}</Source>
          </div>
        ))}
      </section>
      <Source>Mapping a company costs us US$7K–17K; the voice interviews are under US$700.</Source>

      <Section title="The loop" />
      <section className="flow">
        {LOOP.nodes.map((n, i) => (
          <div key={n} className={`flow-node ${i === 3 ? "hot" : ""}`}>{n}</div>
        ))}
      </section>
      <section className="grid3">
        {LOOP.points.map((p) => (
          <div key={p.title} className="card">
            <h2>{p.title}</h2>
            <p className="body">{p.text}</p>
          </div>
        ))}
      </section>

      <Section title="Every link of the chain, every line" />
      <section className="grid4">
        {CHAIN.map((c) => (
          <div key={c.who} className={`card chain ${c.start ? "start" : ""}`}>
            <h2>{c.who}</h2>
            <p className="body">{c.does}</p>
            {c.start && <Tag tone="good">Where we start</Tag>}
          </div>
        ))}
      </section>

      <Section title="Competition" />
      <div className="card table-card">
        <div className="table-wrap">
          <table className="data text-left">
            <thead><tr><th>Who</th><th>What they sell</th><th>Map</th><th>Build</th><th>Run</th><th>LatAm access</th><th>Examples</th></tr></thead>
            <tbody>
              {COMPETITION.map((c) => (
                <tr key={c.group} className={c.group === COMPANY ? "us" : ""}>
                  <td><b>{c.group}</b></td>
                  <td>{c.offer}</td>
                  <td className="mid">{mark(c.map)}</td>
                  <td className="mid">{mark(c.build)}</td>
                  <td className="mid">{mark(c.run)}</td>
                  <td className="mid">{mark(c.latam)}</td>
                  <td>{c.examples}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Source>Others sell a tool or a report. We map, build and run. Competitor funding figures come from company announcements. The Map / Build / Run / access columns are our own assessment from public positioning.</Source>

      <Section title="Where we can grow after the first map" />
      <Callout title={GATE}>The default path is to follow the chain to insurers; the gate unlocks the others.</Callout>
      <div className="card table-card">
        <div className="table-wrap">
          <table className="data text-left">
            <thead><tr><th>Path</th><th>Who pays</th><th>How they pay</th><th>Worth a year, per customer</th></tr></thead>
            <tbody>
              {PATHS.map((p) => (
                <tr key={p.path} className={p.isDefault ? "us" : ""}>
                  <td><b>{p.path}</b> {p.isDefault && <Tag tone="good">Default</Tag>}</td>
                  <td>{p.payer}</td><td>{p.how}</td><td>{p.worth}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Section title="Our way in" />
      <div className="card table-card">
        <div className="table-wrap">
          <table className="data text-left">
            <tbody>
              {ACCESS.map((a) => (
                <tr key={a.k}><td><b>{a.k}</b></td><td>{a.v}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

/* ============================================================================================ */
export function RoadmapTab() {
  const chart = [
    { m: "Month 3", workflows: MILESTONES.rows[2].m3, paying: MILESTONES.rows[3].m3, recurring: MILESTONES.rows[4].m3 },
    { m: "Month 6", workflows: MILESTONES.rows[2].m6, paying: MILESTONES.rows[3].m6, recurring: MILESTONES.rows[4].m6 },
    { m: "Month 12", workflows: MILESTONES.rows[2].m12, paying: MILESTONES.rows[3].m12, recurring: MILESTONES.rows[4].m12 },
  ];
  const ops = [
    { m: "Month 3", interviews: MILESTONES.rows[0].m3, processes: MILESTONES.rows[1].m3 },
    { m: "Month 6", interviews: MILESTONES.rows[0].m6, processes: MILESTONES.rows[1].m6 },
    { m: "Month 12", interviews: MILESTONES.rows[0].m12, processes: MILESTONES.rows[1].m12 },
  ];
  return (
    <>
      <Callout title="By month 12: four workflows live, three paying customers, two recurring">
        What we report each quarter, so an investor can check progress against a number.
      </Callout>
      <div className="card table-card">
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>What we report</th><th>Month 3</th><th>Month 6</th><th>Month 12</th></tr></thead>
            <tbody>
              {MILESTONES.rows.map((r) => (
                <tr key={r.k}><td>{r.k}</td><td>{r.m3}</td><td>{r.m6}</td><td className="strong">{r.m12}</td></tr>
              ))}
              <tr><td>Monthly recurring revenue</td><td>{MILESTONES.mrr.m3}</td><td>{MILESTONES.mrr.m6}</td><td className="strong">{MILESTONES.mrr.m12}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <Source>Also reported: {MILESTONES.alsoReported}</Source>

      <section className="grid">
        <Card title="Commercial milestones" sub="Targets at months 3, 6 and 12">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chart} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="m" fontSize={12} />
              <YAxis fontSize={12} allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="workflows" name="Workflows live" fill={C.teal} radius={[4, 4, 0, 0]} />
              <Bar dataKey="paying" name="Paying customers" fill={C.blue} radius={[4, 4, 0, 0]} />
              <Bar dataKey="recurring" name="On recurring contracts" fill={C.slate} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Operating milestones" sub="Voice interviews run and processes mapped (cumulative)">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={ops} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="m" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Legend />
              <Bar dataKey="interviews" name="Voice interviews" fill={C.teal} radius={[4, 4, 0, 0]} />
              <Bar dataKey="processes" name="Processes mapped" fill={C.light} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </section>
      <Callout title={GATE}>What it unlocks: selling to other brokers, following the chain to insurers, healthcare providers, and running the operation.</Callout>

      <Section title="Team" />
      <section className="grid5">
        {TEAM.map((p) => (
          <div key={p.name} className={`card person ${p.highlight ? "hl" : ""}`}>
            <div className="avatar">{p.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</div>
            <h2>{p.name}</h2>
            <p className="role">{p.role}</p>
            <p className="body small">{p.bio}</p>
          </div>
        ))}
      </section>
      <Source>{FIRST_HIRE} Roles shown as [role] are still to be assigned.</Source>
    </>
  );
}

/* ============================================================================================ */
const evidenceTone = { "In the deck": "good", Hypothesis: "warn", "Gap to close": "bad" } as const;

export function DiligenceTab() {
  const [open, setOpen] = useState<number | null>(0);
  const have = DATA_ROOM.filter((d) => d.have).length;
  return (
    <>
      <Callout title="Questions an investor or a Venture Lab reviewer will ask">
        Each answer is built from the deck, tagged by how strong the evidence is today, with the next proof point that would close it.
      </Callout>

      <Section title="Q and A" />
      <div className="qa">
        {QA.map((x, i) => (
          <div key={x.q} className={`qa-item ${open === i ? "open" : ""}`}>
            <button type="button" className="qa-q" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
              <span>{x.q}</span>
              <span className="qa-tags"><Tag tone={evidenceTone[x.evidence]}>{x.evidence}</Tag><span className="chev">{open === i ? "−" : "+"}</span></span>
            </button>
            {open === i && (
              <div className="qa-a">
                <p>{x.a}</p>
                <p className="next"><b>Next proof point:</b> {x.next}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      <Section title="Risk register (our assessment)" />
      <div className="card table-card">
        <div className="table-wrap">
          <table className="data text-left">
            <thead><tr><th>Risk</th><th>Likelihood</th><th>Impact</th><th>Score</th><th>Mitigation</th></tr></thead>
            <tbody>
              {[...RISKS].sort((a, b) => b.likelihood * b.impact - a.likelihood * a.impact).map((r) => {
                const score = r.likelihood * r.impact;
                return (
                  <tr key={r.risk}>
                    <td>{r.risk}</td>
                    <td>{["", "Low", "Medium", "High"][r.likelihood]}</td>
                    <td>{["", "Low", "Medium", "High"][r.impact]}</td>
                    <td><Tag tone={score >= 6 ? "bad" : score >= 4 ? "warn" : "good"}>{score}</Tag></td>
                    <td>{r.mitigation}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <Source>Score = likelihood × impact on a 1–3 scale. This is a judgement, not a measurement.</Source>

      <Section title={`Data room checklist: ${have} of ${DATA_ROOM.length} ready`} />
      <div className="card table-card">
        <div className="table-wrap">
          <table className="data text-left">
            <tbody>
              {DATA_ROOM.map((d) => (
                <tr key={d.item}>
                  <td><Tag tone={d.have ? "good" : "warn"}>{d.have ? "Ready" : "To do"}</Tag></td>
                  <td><b>{d.item}</b></td>
                  <td>{d.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

/* ============================================================================================ */
export function SourcesTab() {
  return (
    <>
      <Callout title="Figures are ranges and estimates unless a source is shown">
        Sources and assumptions behind the ranges in the deck. The simulated claims data in the “Pilot simulation” tab is synthetic.
      </Callout>
      <div className="card table-card">
        <div className="table-wrap">
          <table className="data text-left">
            <thead><tr><th>Figure</th><th>Value</th><th>Basis</th></tr></thead>
            <tbody>
              {SOURCES.map((s) => (
                <tr key={s.figure}><td><b>{s.figure}</b></td><td>{s.value}</td><td>{s.basis}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
