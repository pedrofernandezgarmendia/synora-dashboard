import type { Brokerage, Claim } from "./data";

export const SLA_HOURS = 48; // service-level target used for the SLA metric
export const LINES = ["health", "auto", "property", "life"] as const;
export const STATUSES = ["approved", "appealed_won", "denied", "appealed_lost"] as const;

export type Filters = {
  line: string; // "all" or a line
  brokerage: string; // "all" or a brokerage id
  tier: string; // "all" | small | mid | large
  from: string; // YYYY-MM or ""
  to: string; // YYYY-MM or ""
};

export const defaultFilters: Filters = { line: "all", brokerage: "all", tier: "all", from: "", to: "" };

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const avg = (xs: number[]) => (xs.length ? sum(xs) / xs.length : 0);
export const round = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const pct = (num: number, den: number) => (den ? (100 * num) / den : 0);

export function percentile(xs: number[], p: number) {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const i = (s.length - 1) * p;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
}

const isAi = (c: Claim) => c.handled_by === "ai_agent";
const won = (c: Claim) => c.status === "approved" || c.status === "appealed_won";
const appealed = (c: Claim) => c.status === "appealed_won" || c.status === "appealed_lost";

export function applyFilters(claims: Claim[], brokerages: Brokerage[], f: Filters) {
  const tierOf = new Map(brokerages.map((b) => [b.id, b.size_tier]));
  return claims.filter((c) => {
    if (f.line !== "all" && c.line !== f.line) return false;
    if (f.brokerage !== "all" && String(c.brokerage_id) !== f.brokerage) return false;
    if (f.tier !== "all" && tierOf.get(c.brokerage_id) !== f.tier) return false;
    const m = c.submitted_at.slice(0, 7);
    if (f.from && m < f.from) return false;
    if (f.to && m > f.to) return false;
    return true;
  });
}

/** Group helper that keeps insertion order stable after sorting keys. */
function groupBy<T>(rows: T[], key: (r: T) => string) {
  const m = new Map<string, T[]>();
  for (const r of rows) {
    const k = key(r);
    const arr = m.get(k);
    if (arr) arr.push(r);
    else m.set(k, [r]);
  }
  return m;
}

type Stats = ReturnType<typeof stats>;

function stats(rows: Claim[], baseline: Record<string, number>) {
  const ai = rows.filter(isAi);
  const hu = rows.filter((r) => !isAi(r));
  const savings = sum(ai.map((c) => (baseline[c.line] ?? 0) - c.cost_to_process));
  return {
    n: rows.length,
    nAi: ai.length,
    nHuman: hu.length,
    aiShare: pct(ai.length, rows.length),
    hoursAi: avg(ai.map((c) => c.processing_hours)),
    hoursHuman: avg(hu.map((c) => c.processing_hours)),
    costAi: avg(ai.map((c) => c.cost_to_process)),
    costHuman: avg(hu.map((c) => c.cost_to_process)),
    costAll: avg(rows.map((c) => c.cost_to_process)),
    approvalAi: pct(ai.filter(won).length, ai.length),
    approvalHuman: pct(hu.filter(won).length, hu.length),
    approvalAll: pct(rows.filter(won).length, rows.length),
    denialRate: pct(rows.filter((c) => c.status === "denied" || c.status === "appealed_lost").length, rows.length),
    appealRate: pct(rows.filter(appealed).length, rows.length),
    overturnRate: pct(rows.filter((c) => c.status === "appealed_won").length, rows.filter(appealed).length),
    slaAi: pct(ai.filter((c) => c.processing_hours <= SLA_HOURS).length, ai.length),
    slaHuman: pct(hu.filter((c) => c.processing_hours <= SLA_HOURS).length, hu.length),
    slaAll: pct(rows.filter((c) => c.processing_hours <= SLA_HOURS).length, rows.length),
    p50: percentile(rows.map((c) => c.processing_hours), 0.5),
    p90: percentile(rows.map((c) => c.processing_hours), 0.9),
    p90Ai: percentile(ai.map((c) => c.processing_hours), 0.9),
    p90Human: percentile(hu.map((c) => c.processing_hours), 0.9),
    amount: sum(rows.map((c) => c.amount_claimed)),
    avgAmount: avg(rows.map((c) => c.amount_claimed)),
    totalCost: sum(rows.map((c) => c.cost_to_process)),
    savings,
  };
}

/** Human cost per line from the FULL dataset, so savings are measured against a stable baseline. */
export function humanBaseline(all: Claim[]) {
  const out: Record<string, number> = {};
  for (const line of LINES) out[line] = avg(all.filter((c) => c.line === line && !isAi(c)).map((c) => c.cost_to_process));
  return out;
}

export function analyze(all: Claim[], rows: Claim[], brokerages: Brokerage[]) {
  const baseline = humanBaseline(all);
  const t = stats(rows, baseline);
  const nameOf = new Map(brokerages.map((b) => [b.id, b]));

  // ---- monthly series
  let cum = 0;
  const monthly = [...groupBy(rows, (c) => c.submitted_at.slice(0, 7)).entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, r]) => {
      const s = stats(r, baseline);
      cum += s.savings;
      return {
        month,
        claims: s.n,
        ai: s.nAi,
        human: s.nHuman,
        aiSharePct: round(s.aiShare),
        hoursAi: s.nAi ? round(s.hoursAi) : null,
        hoursHuman: s.nHuman ? round(s.hoursHuman) : null,
        costPerClaim: round(s.costAll, 2),
        approvalPct: round(s.approvalAll),
        slaPct: round(s.slaAll),
        savings: Math.round(s.savings),
        cumSavings: Math.round(cum),
      };
    });

  // ---- by line
  const byLine = LINES.map((line) => {
    const s = stats(rows.filter((c) => c.line === line), baseline);
    return {
      line,
      claims: s.n,
      aiSharePct: round(s.aiShare),
      costHuman: round(s.costHuman, 2),
      costAi: round(s.costAi, 2),
      hoursHuman: round(s.hoursHuman),
      hoursAi: round(s.hoursAi),
      costReductionPct: s.costHuman ? round(100 * (1 - s.costAi / s.costHuman), 0) : 0,
      approvalAi: round(s.approvalAi),
      approvalHuman: round(s.approvalHuman),
      savings: Math.round(s.savings),
    };
  }).filter((l) => l.claims > 0);

  // ---- outcomes by handler (stacked, % of that handler's claims)
  const outcomes = (["human", "ai_agent"] as const).map((h) => {
    const r = rows.filter((c) => c.handled_by === h);
    const row: Record<string, number | string> = { handler: h === "ai_agent" ? "AI agent" : "Human" };
    for (const s of STATUSES) row[s] = round(pct(r.filter((c) => c.status === s).length, r.length));
    return row;
  });

  // ---- turnaround distribution (histogram)
  const edges = [0, 6, 12, 24, 48, 72, 120, 240, Infinity];
  const labels = ["<6h", "6-12h", "12-24h", "1-2d", "2-3d", "3-5d", "5-10d", "10d+"];
  const distribution = labels.map((label, i) => {
    const inBucket = (c: Claim) => c.processing_hours >= edges[i] && c.processing_hours < edges[i + 1];
    const h = rows.filter((c) => !isAi(c));
    const a = rows.filter(isAi);
    return {
      bucket: label,
      human: round(pct(h.filter(inBucket).length, h.length)),
      ai: round(pct(a.filter(inBucket).length, a.length)),
    };
  });

  // ---- claim size bands
  const bands = [
    { label: "<$1k", lo: 0, hi: 1000 },
    { label: "$1-3k", lo: 1000, hi: 3000 },
    { label: "$3-10k", lo: 3000, hi: 10000 },
    { label: "$10-30k", lo: 10000, hi: 30000 },
    { label: "$30k+", lo: 30000, hi: Infinity },
  ];
  const bySize = bands
    .map((b) => {
      const r = rows.filter((c) => c.amount_claimed >= b.lo && c.amount_claimed < b.hi);
      const s = stats(r, baseline);
      return { band: b.label, claims: s.n, aiSharePct: round(s.aiShare), approvalPct: round(s.approvalAll), hoursAvg: round(avg(r.map((c) => c.processing_hours))) };
    })
    .filter((b) => b.claims > 0);

  // ---- brokerage leaderboard
  const brokerageRows = [...groupBy(rows, (c) => String(c.brokerage_id)).entries()]
    .map(([id, r]) => {
      const b = nameOf.get(Number(id));
      const s = stats(r, baseline);
      return {
        id: Number(id),
        name: b?.name ?? `Brokerage ${id}`,
        tier: b?.size_tier ?? "",
        country: b?.country ?? "",
        claims: s.n,
        aiSharePct: round(s.aiShare),
        hoursAi: s.nAi ? round(s.hoursAi) : null,
        hoursHuman: s.nHuman ? round(s.hoursHuman) : null,
        approvalPct: round(s.approvalAll),
        slaPct: round(s.slaAll),
        costPerClaim: round(s.costAll, 2),
        savings: Math.round(s.savings),
      };
    })
    .sort((a, b) => b.savings - a.savings);

  // ---- size tier comparison
  const tierOf = new Map(brokerages.map((b) => [b.id, b.size_tier]));
  const byTier = (["small", "mid", "large"] as const)
    .map((tier) => {
      const s = stats(rows.filter((c) => tierOf.get(c.brokerage_id) === tier), baseline);
      return { tier, claims: s.n, aiSharePct: round(s.aiShare), costPerClaim: round(s.costAll, 2), slaPct: round(s.slaAll) };
    })
    .filter((x) => x.claims > 0);

  // ---- line x month heatmap of AI share
  const months = monthly.map((m) => m.month);
  const heat = LINES.map((line) => ({
    line,
    cells: months.map((m) => {
      const r = rows.filter((c) => c.line === line && c.submitted_at.startsWith(m));
      return { month: m, n: r.length, value: r.length ? round(pct(r.filter(isAi).length, r.length), 0) : null };
    }),
  })).filter((h) => h.cells.some((c) => c.n > 0));

  // ---- projection: scale average monthly savings to a year
  const activeMonths = Math.max(1, monthly.length);
  const annualizedSavings = Math.round((t.savings / activeMonths) * 12);

  const speedup = t.hoursAi > 0 ? t.hoursHuman / t.hoursAi : 0;
  const hoursSavedPct = t.hoursHuman ? 100 * (1 - t.hoursAi / t.hoursHuman) : 0;
  const costSavedPct = t.costHuman ? 100 * (1 - t.costAi / t.costHuman) : 0;
  const hoursSaved = t.nAi * (t.hoursHuman - t.hoursAi);

  // first-vs-last month adoption trend
  const first = monthly[0];
  const last = monthly[monthly.length - 1];
  const adoptionDelta = first && last ? last.aiSharePct - first.aiSharePct : 0;

  const insights = buildInsights({ t, byLine, brokerageRows, hoursSavedPct, costSavedPct, adoptionDelta, first, last, monthsCount: monthly.length });

  return {
    t,
    kpi: { speedup: round(speedup), hoursSavedPct: round(hoursSavedPct, 0), costSavedPct: round(costSavedPct, 0), hoursSaved: Math.round(hoursSaved), annualizedSavings, adoptionDelta: round(adoptionDelta), costPer1k: t.amount ? round((t.totalCost / t.amount) * 1000, 2) : 0 },
    monthly,
    byLine,
    outcomes,
    distribution,
    bySize,
    brokerageRows,
    byTier,
    heat,
    months,
    insights,
    baseline,
  };
}

function buildInsights(x: {
  t: Stats;
  byLine: { line: string; costReductionPct: number; aiSharePct: number; savings: number }[];
  brokerageRows: { name: string; savings: number; aiSharePct: number }[];
  hoursSavedPct: number;
  costSavedPct: number;
  adoptionDelta: number;
  first?: { month: string; aiSharePct: number };
  last?: { month: string; aiSharePct: number };
  monthsCount: number;
}) {
  const out: string[] = [];
  const { t } = x;
  if (!t.n) return ["No claims match the current filters."];
  out.push(`AI agents handled ${round(t.aiShare)}% of ${t.n.toLocaleString("en-US")} claims, with an average turnaround ${round(x.hoursSavedPct, 0)}% shorter than human handling.`);
  out.push(`Average cost per AI-handled claim is $${round(t.costAi, 2)} versus $${round(t.costHuman, 2)} for human handling (${round(x.costSavedPct, 0)}% lower).`);
  if (x.first && x.last && x.monthsCount > 1)
    out.push(`AI share moved from ${x.first.aiSharePct}% in ${x.first.month} to ${x.last.aiSharePct}% in ${x.last.month} (${x.adoptionDelta >= 0 ? "+" : ""}${round(x.adoptionDelta)} points).`);
  const diff = t.approvalAi - t.approvalHuman;
  out.push(`Approval rate is ${round(t.approvalAi)}% for AI and ${round(t.approvalHuman)}% for humans (${diff >= 0 ? "+" : ""}${round(diff)} points), so speed gains are not coming at the expense of approvals in this sample.`);
  out.push(`${round(t.slaAi, 0)}% of AI-handled claims close within ${SLA_HOURS} hours, against ${round(t.slaHuman, 0)}% for humans.`);
  const bestLine = [...x.byLine].sort((a, b) => b.savings - a.savings)[0];
  if (bestLine) out.push(`The ${bestLine.line} line contributes the largest savings ($${bestLine.savings.toLocaleString("en-US")}), with a ${bestLine.costReductionPct}% lower cost per claim.`);
  const topB = x.brokerageRows[0];
  if (topB && x.brokerageRows.length > 1) out.push(`${topB.name} leads on savings ($${topB.savings.toLocaleString("en-US")}) with an AI share of ${topB.aiSharePct}%.`);
  return out;
}

export function toCsv(rows: Claim[]) {
  const head = ["id", "brokerage_id", "line", "submitted_at", "amount_claimed", "handled_by", "processing_hours", "status", "cost_to_process"];
  return [head.join(","), ...rows.map((r) => head.map((h) => (r as unknown as Record<string, unknown>)[h]).join(","))].join("\n");
}
