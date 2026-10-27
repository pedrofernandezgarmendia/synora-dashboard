"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Brokerage, Claim } from "@/lib/data";
import { SLA_HOURS, analyze, applyFilters, defaultFilters, toCsv, type Filters } from "@/lib/analytics";

const C = { ai: "#0f766e", human: "#94a3b8", accent: "#1d4ed8", amber: "#b45309", rose: "#be123c", aiLight: "#5eead4" };
const STATUS_COLORS: Record<string, string> = {
  approved: "#0f766e",
  appealed_won: "#5eead4",
  denied: "#94a3b8",
  appealed_lost: "#be123c",
};
const STATUS_LABELS: Record<string, string> = {
  approved: "Approved",
  appealed_won: "Appeal won",
  denied: "Denied",
  appealed_lost: "Appeal lost",
};

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const usd2 = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pctFmt = (n: number) => `${n}%`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Kpi({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: "ai" | "neutral" }) {
  return (
    <div className="kpi">
      <div className="kpi-label">{label}</div>
      <div className={`kpi-value ${tone === "neutral" ? "neutral" : ""}`}>{value}</div>
      {note && <div className="kpi-note">{note}</div>}
    </div>
  );
}

function Card({ title, sub, children, wide }: { title: string; sub?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`card ${wide ? "wide" : ""}`}>
      <h2>{title}</h2>
      {sub && <p className="card-sub">{sub}</p>}
      {children}
    </div>
  );
}

function heatColor(v: number | null) {
  if (v === null) return "transparent";
  const a = Math.min(1, Math.max(0.08, v / 100));
  return `rgba(15, 118, 110, ${a})`;
}

type SortKey = "name" | "claims" | "aiSharePct" | "hoursAi" | "approvalPct" | "slaPct" | "costPerClaim" | "savings";

export default function PilotSim({
  claims,
  brokerages,
  source,
}: {
  claims: Claim[];
  brokerages: Brokerage[];
  source: "supabase" | "sample";
}) {
  const [f, setF] = useState<Filters>(defaultFilters);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "savings", dir: -1 });

  const allMonths = useMemo(() => [...new Set(claims.map((c) => c.submitted_at.slice(0, 7)))].sort(), [claims]);
  const rows = useMemo(() => applyFilters(claims, brokerages, f), [claims, brokerages, f]);
  const a = useMemo(() => analyze(claims, rows, brokerages), [claims, rows, brokerages]);
  const { t, kpi } = a;

  const table = useMemo(() => {
    const copy = [...a.brokerageRows];
    copy.sort((x, y) => {
      const xv = x[sort.key] ?? -1;
      const yv = y[sort.key] ?? -1;
      if (typeof xv === "string" && typeof yv === "string") return xv.localeCompare(yv) * sort.dir;
      return ((xv as number) - (yv as number)) * sort.dir;
    });
    return copy;
  }, [a.brokerageRows, sort]);

  const set = (patch: Partial<Filters>) => setF((p) => ({ ...p, ...patch }));
  const filtered = JSON.stringify(f) !== JSON.stringify(defaultFilters);
  const head = (key: SortKey, label: string) => (
    <th onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : -1 }))} className="sortable">
      {label} {sort.key === key ? (sort.dir === 1 ? "▲" : "▼") : ""}
    </th>
  );

  function download() {
    const blob = new Blob([toCsv(rows)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "synora-claims-filtered.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>

      <div className="callout">
        <b>Illustrative simulation, not pilot results.</b>
        <div>
          This tab shows the kind of reporting the product would produce once agents run claims. The {claims.length.toLocaleString("en-US")} claims are synthetic and
          were generated for the demo. Today the real status is: first call held with the pilot brokerage and mapping under way.
          {" "}Data source: <b>{source === "supabase" ? "Supabase (synthetic rows)" : "bundled sample (synthetic)"}</b>.
        </div>
      </div>

      {/* ---------- Filters ---------- */}
      <section className="filters" aria-label="Filters">
        <label>
          Line
          <select value={f.line} onChange={(e) => set({ line: e.target.value })}>
            <option value="all">All lines</option>
            {["health", "auto", "property", "life"].map((l) => (
              <option key={l} value={l}>{cap(l)}</option>
            ))}
          </select>
        </label>
        <label>
          Brokerage
          <select value={f.brokerage} onChange={(e) => set({ brokerage: e.target.value })}>
            <option value="all">All brokerages</option>
            {brokerages.map((b) => (
              <option key={b.id} value={String(b.id)}>{b.name}</option>
            ))}
          </select>
        </label>
        <label>
          Size tier
          <select value={f.tier} onChange={(e) => set({ tier: e.target.value })}>
            <option value="all">All tiers</option>
            {["small", "mid", "large"].map((s) => (
              <option key={s} value={s}>{cap(s)}</option>
            ))}
          </select>
        </label>
        <label>
          From
          <select value={f.from} onChange={(e) => set({ from: e.target.value })}>
            <option value="">Start</option>
            {allMonths.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </label>
        <label>
          To
          <select value={f.to} onChange={(e) => set({ to: e.target.value })}>
            <option value="">End</option>
            {allMonths.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </label>
        <div className="filter-actions">
          <button type="button" onClick={() => setF(defaultFilters)} disabled={!filtered}>Reset</button>
          <button type="button" onClick={download} disabled={!rows.length}>Export CSV ({rows.length.toLocaleString("en-US")})</button>
        </div>
      </section>

      {!rows.length ? (
        <p className="empty">No claims match these filters. Try widening the date range or resetting.</p>
      ) : (
        <>
          {/* ---------- Insights ---------- */}
          <section className="insights" aria-label="Key insights">
            <h2>Key insights</h2>
            <ul>
              {a.insights.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </section>

          {/* ---------- KPIs ---------- */}
          <section className="kpis">
            <Kpi label="Claims processed" value={t.n.toLocaleString("en-US")} note={`${usd(t.amount)} claimed in total`} tone="neutral" />
            <Kpi label="Handled by AI agents" value={`${round1(t.aiShare)}%`} note={`${t.nAi.toLocaleString("en-US")} AI · ${t.nHuman.toLocaleString("en-US")} human`} />
            <Kpi label="Turnaround speed-up" value={`${kpi.speedup}x`} note={`${kpi.hoursSavedPct}% faster · ${t.hoursAi ? round1(t.hoursAi) : 0}h vs ${round1(t.hoursHuman)}h`} />
            <Kpi label="Lower cost per claim" value={`${kpi.costSavedPct}%`} note={`${usd2(t.costAi)} vs ${usd2(t.costHuman)}`} />
            <Kpi label="Estimated savings" value={usd(t.savings)} note="vs. human cost baseline per line" />
            <Kpi label="Annualized savings" value={usd(kpi.annualizedSavings)} note="run-rate of selected period" />
            <Kpi label="Hours saved" value={kpi.hoursSaved.toLocaleString("en-US")} note="staff-time equivalent" />
            <Kpi label="Approval rate" value={`${round1(t.approvalAll)}%`} note={`AI ${round1(t.approvalAi)}% · Human ${round1(t.approvalHuman)}%`} tone="neutral" />
            <Kpi label={`Within ${SLA_HOURS}h SLA`} value={`${round1(t.slaAll)}%`} note={`AI ${round1(t.slaAi)}% · Human ${round1(t.slaHuman)}%`} />
            <Kpi label="P90 turnaround" value={`${round1(t.p90)}h`} note={`median ${round1(t.p50)}h`} tone="neutral" />
            <Kpi label="Appeal overturn rate" value={`${round1(t.overturnRate)}%`} note={`${round1(t.appealRate)}% of claims appealed`} tone="neutral" />
            <Kpi label="Cost per $1,000 claimed" value={usd2(kpi.costPer1k)} note={`avg claim ${usd(t.avgAmount)}`} tone="neutral" />
          </section>

          {/* ---------- Adoption & speed ---------- */}
          <h3 className="section">Adoption and speed</h3>
          <section className="grid">
            <Card title="AI share of claims by month" sub="Share of claims handled end to end by AI agents">
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={a.monthly} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis unit="%" fontSize={12} domain={[0, 100]} />
                  <Tooltip />
                  <Area type="monotone" dataKey="aiSharePct" name="AI share" stroke={C.ai} fill={C.ai} fillOpacity={0.18} strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </Card>
            <Card title="Claims volume by handler" sub="Monthly claims, stacked">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={a.monthly} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="human" name="Human" stackId="v" fill={C.human} />
                  <Bar dataKey="ai" name="AI agent" stackId="v" fill={C.ai} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
            <Card title="Average turnaround (hours)" sub="Human vs AI by month">
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={a.monthly} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="hoursHuman" name="Human" stroke={C.human} strokeWidth={3} dot={false} connectNulls />
                  <Line type="monotone" dataKey="hoursAi" name="AI agent" stroke={C.ai} strokeWidth={3} dot={false} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </Card>
            <Card title="Turnaround distribution" sub="Share of each handler's claims by time to close">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={a.distribution} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="bucket" fontSize={12} />
                  <YAxis unit="%" fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="human" name="Human" fill={C.human} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="ai" name="AI agent" fill={C.ai} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </section>

          {/* ---------- Cost & savings ---------- */}
          <h3 className="section">Cost and savings</h3>
          <section className="grid">
            <Card title="Cumulative estimated savings (USD)" sub="Monthly savings (bars) and running total (line)">
              <ResponsiveContainer width="100%" height={260}>
                <ComposedChart data={a.monthly} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(v: number) => usd(v)} />
                  <Legend />
                  <Bar dataKey="savings" name="Monthly savings" fill={C.aiLight} radius={[4, 4, 0, 0]} />
                  <Line type="monotone" dataKey="cumSavings" name="Cumulative" stroke={C.ai} strokeWidth={3} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </Card>
            <Card title="Cost per claim by line (USD)" sub="Average cost to process, Human vs AI">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={a.byLine} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="line" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(v: number) => usd2(v)} />
                  <Legend />
                  <Bar dataKey="costHuman" name="Human" fill={C.human} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="costAi" name="AI agent" fill={C.ai} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
            <Card title="Average cost per claim over time (USD)" sub="Blended across all handlers; falls as AI share rises">
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={a.monthly} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} domain={["auto", "auto"]} />
                  <Tooltip formatter={(v: number) => usd2(v)} />
                  <Line type="monotone" dataKey="costPerClaim" name="Cost per claim" stroke={C.accent} strokeWidth={3} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </Card>
            <Card title="Savings by line (USD)" sub="Estimated savings vs. human baseline cost per line">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={a.byLine} layout="vertical" margin={{ top: 8, right: 24, left: 16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" fontSize={12} />
                  <YAxis type="category" dataKey="line" fontSize={12} width={70} />
                  <Tooltip formatter={(v: number) => usd(v)} />
                  <Bar dataKey="savings" name="Savings" fill={C.ai} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </section>

          {/* ---------- Quality ---------- */}
          <h3 className="section">Quality and outcomes</h3>
          <section className="grid">
            <Card title="Claim outcomes by handler" sub="Share of each handler's claims by final status">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={a.outcomes} layout="vertical" margin={{ top: 8, right: 24, left: 16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" unit="%" fontSize={12} domain={[0, 100]} allowDataOverflow />
                  <YAxis type="category" dataKey="handler" fontSize={12} width={70} />
                  <Tooltip formatter={(v: number) => pctFmt(v)} />
                  <Legend formatter={(v: string) => STATUS_LABELS[v] ?? v} />
                  {Object.keys(STATUS_COLORS).map((s) => (
                    <Bar key={s} dataKey={s} name={s} stackId="o" fill={STATUS_COLORS[s]} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </Card>
            <Card title="Approval rate by month" sub="Approved plus appeals won, all handlers">
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={a.monthly} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis unit="%" fontSize={12} domain={[0, 100]} />
                  <Tooltip formatter={(v: number) => pctFmt(v)} />
                  <Legend />
                  <Line type="monotone" dataKey="approvalPct" name="Approval rate" stroke={C.ai} strokeWidth={3} dot={false} />
                  <Line type="monotone" dataKey="slaPct" name={`Within ${SLA_HOURS}h`} stroke={C.amber} strokeWidth={3} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </Card>
            <Card title="Approval rate by line" sub="AI agent vs human">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={a.byLine} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="line" fontSize={12} />
                  <YAxis unit="%" fontSize={12} domain={[0, 100]} />
                  <Tooltip formatter={(v: number) => pctFmt(v)} />
                  <Legend />
                  <Bar dataKey="approvalHuman" name="Human" fill={C.human} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="approvalAi" name="AI agent" fill={C.ai} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
            <Card title="AI share and speed by claim size" sub="Larger claims tend to stay with humans">
              <ResponsiveContainer width="100%" height={260}>
                <ComposedChart data={a.bySize} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="band" fontSize={12} />
                  <YAxis yAxisId="l" unit="%" fontSize={12} domain={[0, 100]} />
                  <YAxis yAxisId="r" orientation="right" fontSize={12} unit="h" />
                  <Tooltip />
                  <Legend />
                  <Bar yAxisId="l" dataKey="aiSharePct" name="AI share %" fill={C.ai} radius={[4, 4, 0, 0]} />
                  <Line yAxisId="r" type="monotone" dataKey="hoursAvg" name="Avg hours" stroke={C.amber} strokeWidth={3} />
                </ComposedChart>
              </ResponsiveContainer>
            </Card>
          </section>

          {/* ---------- Segments ---------- */}
          <h3 className="section">Segments</h3>
          <section className="grid">
            <Card title="AI share heatmap: line by month" sub="Darker means a higher share of claims handled by AI" wide>
              <div className="heat-wrap">
                <table className="heat">
                  <thead>
                    <tr>
                      <th />
                      {a.months.map((m) => (
                        <th key={m}>{m.slice(2)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {a.heat.map((h) => (
                      <tr key={h.line}>
                        <th>{cap(h.line)}</th>
                        {h.cells.map((c) => (
                          <td key={c.month} style={{ background: heatColor(c.value) }} title={`${cap(h.line)} ${c.month}: ${c.value ?? "no claims"}${c.value !== null ? "%" : ""} (${c.n} claims)`}>
                            {c.value === null ? "–" : `${c.value}%`}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <Card title="By brokerage size tier" sub="AI share and SLA compliance, in percent">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={a.byTier} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="tier" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="aiSharePct" name="AI share %" fill={C.ai} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="slaPct" name={`Within ${SLA_HOURS}h %`} fill={C.accent} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
            <Card title="Average turnaround by line (hours)" sub="Human vs AI agent">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={a.byLine} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="line" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="hoursHuman" name="Human" fill={C.human} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="hoursAi" name="AI agent" fill={C.ai} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </section>

          {/* ---------- Brokerage table ---------- */}
          <h3 className="section">Brokerage leaderboard</h3>
          <div className="card table-card">
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    {head("name", "Brokerage")}
                    <th>Tier</th>
                    {head("claims", "Claims")}
                    {head("aiSharePct", "AI share")}
                    {head("hoursAi", "AI hours")}
                    {head("approvalPct", "Approval")}
                    {head("slaPct", `≤${SLA_HOURS}h`)}
                    {head("costPerClaim", "Cost/claim")}
                    {head("savings", "Savings")}
                  </tr>
                </thead>
                <tbody>
                  {table.map((b) => (
                    <tr key={b.id}>
                      <td>{b.name}</td>
                      <td>{cap(b.tier)}</td>
                      <td>{b.claims.toLocaleString("en-US")}</td>
                      <td>{b.aiSharePct}%</td>
                      <td>{b.hoursAi ?? "–"}</td>
                      <td>{b.approvalPct}%</td>
                      <td>{b.slaPct}%</td>
                      <td>{usd2(b.costPerClaim)}</td>
                      <td className="strong">{usd(b.savings)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <footer className="footer">
        Illustrative demo. All figures are synthetic and not Synora results. Company name is a placeholder. Savings are estimated against the average human cost per claim for each line; the {SLA_HOURS}-hour SLA is an assumption.
      </footer>
    </div>
  );
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}
