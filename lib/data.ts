import { createClient } from "@supabase/supabase-js";
import fallback from "./fallback.json";

export type Claim = {
  id: number;
  brokerage_id: number;
  line: "health" | "auto" | "life" | "property";
  submitted_at: string;
  amount_claimed: number;
  handled_by: "human" | "ai_agent";
  processing_hours: number;
  status: "approved" | "denied" | "appealed_won" | "appealed_lost";
  cost_to_process: number;
};

export type Brokerage = {
  id: number;
  name: string;
  country: string;
  size_tier: string;
  onboarded_at: string;
};

export type Dataset = { claims: Claim[]; brokerages: Brokerage[]; source: "supabase" | "sample" };

const PAGE = 1000; // Supabase returns at most 1000 rows per request

export async function loadDataset(): Promise<Dataset> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (url && key) {
    try {
      const sb = createClient(url, key);
      const brokerages = await sb.from("brokerages").select("*").order("id");
      if (brokerages.error) throw brokerages.error;

      const claims: Claim[] = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await sb
          .from("claims")
          .select("*")
          .order("id")
          .range(from, from + PAGE - 1);
        if (error) throw error;
        claims.push(...(data as Claim[]));
        if (!data || data.length < PAGE) break;
      }
      if (claims.length > 0) {
        return { claims, brokerages: brokerages.data as Brokerage[], source: "supabase" };
      }
    } catch (e) {
      console.error("Supabase load failed, using bundled sample data:", e);
    }
  }
  return { ...(fallback as unknown as { claims: Claim[]; brokerages: Brokerage[] }), source: "sample" };
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const round = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

export function summarize(claims: Claim[]) {
  const ai = claims.filter((c) => c.handled_by === "ai_agent");
  const human = claims.filter((c) => c.handled_by === "human");

  const months = new Map<string, Claim[]>();
  for (const c of claims) {
    const m = c.submitted_at.slice(0, 7);
    months.set(m, [...(months.get(m) ?? []), c]);
  }
  const monthly = [...months.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, rows]) => {
      const h = rows.filter((r) => r.handled_by === "human");
      const a = rows.filter((r) => r.handled_by === "ai_agent");
      return {
        month,
        claims: rows.length,
        aiSharePct: round((100 * a.length) / rows.length),
        hoursHuman: h.length ? round(avg(h.map((r) => r.processing_hours))) : null,
        hoursAi: a.length ? round(avg(a.map((r) => r.processing_hours))) : null,
        costPerClaim: round(avg(rows.map((r) => r.cost_to_process)), 2),
      };
    });

  const lines = (["health", "auto", "property", "life"] as const).map((line) => {
    const rows = claims.filter((c) => c.line === line);
    const h = rows.filter((r) => r.handled_by === "human");
    const a = rows.filter((r) => r.handled_by === "ai_agent");
    return {
      line,
      claims: rows.length,
      costHuman: round(avg(h.map((r) => r.cost_to_process)), 2),
      costAi: round(avg(a.map((r) => r.cost_to_process)), 2),
    };
  });

  const avgCostHuman = avg(human.map((c) => c.cost_to_process));
  const avgCostAi = avg(ai.map((c) => c.cost_to_process));
  const avgHoursHuman = avg(human.map((c) => c.processing_hours));
  const avgHoursAi = avg(ai.map((c) => c.processing_hours));

  return {
    totals: {
      claims: claims.length,
      aiSharePct: round((100 * ai.length) / Math.max(1, claims.length)),
      hoursSavedPct: round(100 * (1 - avgHoursAi / Math.max(avgHoursHuman, 1e-9)), 0),
      costSavedPct: round(100 * (1 - avgCostAi / Math.max(avgCostHuman, 1e-9)), 0),
      estSavings: Math.round(ai.length * (avgCostHuman - avgCostAi)),
    },
    monthly,
    lines,
  };
}
