"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { summarize } from "@/lib/data";

type Summary = ReturnType<typeof summarize>;

const COLORS = { ai: "#0f766e", human: "#94a3b8", accent: "#1d4ed8" };

function Kpi({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="kpi">
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {note && <div className="kpi-note">{note}</div>}
    </div>
  );
}

export default function Dashboard({
  summary,
  brokerageCount,
  source,
}: {
  summary: Summary;
  brokerageCount: number;
  source: "supabase" | "sample";
}) {
  const { totals, monthly, lines } = summary;
  const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

  return (
    <main className="page">
      <header className="header">
        <div>
          <h1>Synora</h1>
          <p className="sub">AI Workforce for Insurance: pilot performance, AI agents vs. human handling</p>
        </div>
        <span className={`badge ${source}`}>
          {source === "supabase" ? "Live: Supabase" : "Sample data (synthetic)"}
        </span>
      </header>

      <section className="kpis">
        <Kpi label="Claims processed" value={totals.claims.toLocaleString("en-US")} note={`${brokerageCount} brokerages`} />
        <Kpi label="Handled by AI agents" value={`${totals.aiSharePct}%`} note="of all claims" />
        <Kpi label="Faster turnaround" value={`${totals.hoursSavedPct}%`} note="AI vs. human, avg hours" />
        <Kpi label="Lower cost per claim" value={`${totals.costSavedPct}%`} note={`≈ ${usd(totals.estSavings)} saved`} />
      </section>

      <section className="grid">
        <div className="card">
          <h2>AI share of claims by month</h2>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={monthly} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis unit="%" fontSize={12} domain={[0, 100]} />
              <Tooltip />
              <Line type="monotone" dataKey="aiSharePct" name="AI share" stroke={COLORS.ai} strokeWidth={3} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2>Average turnaround (hours)</h2>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={monthly} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="hoursHuman" name="Human" stroke={COLORS.human} strokeWidth={3} dot={false} connectNulls />
              <Line type="monotone" dataKey="hoursAi" name="AI agent" stroke={COLORS.ai} strokeWidth={3} dot={false} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2>Cost per claim by line (USD)</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={lines} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="line" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Legend />
              <Bar dataKey="costHuman" name="Human" fill={COLORS.human} radius={[4, 4, 0, 0]} />
              <Bar dataKey="costAi" name="AI agent" fill={COLORS.ai} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2>Claims volume by month</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={monthly} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Bar dataKey="claims" name="Claims" fill={COLORS.accent} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <footer className="footer">
        Illustrative demo. All figures are synthetic and not Synora results. Company name is a placeholder.
      </footer>
    </main>
  );
}
