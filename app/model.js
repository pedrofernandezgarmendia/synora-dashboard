// Three-scenario monthly model, Jan 2027 – Dec 2029, on the team's price list. Assumptions, not actuals.
const S = {
  Conservative: { b_start: 7, b_adds: [2, 5, 8], i_adds: [0, 1, 2], i_start: 18, b_setup: 42000, b_mrr: 3000, b_churn: 0.2, b_run: 2000, b_cost1: 60000, b_floor: 30000, i_setup: 64000, i_mrr: 4000, i_churn: 0.1, i_run: 3000, i_cost1: 90000, i_floor: 50000, decay: 0.1 },
  Base: { b_start: 5, b_adds: [3, 8, 14], i_adds: [0, 2, 4], i_start: 15, b_setup: 60000, b_mrr: 5000, b_churn: 0.15, b_run: 1500, b_cost1: 45000, b_floor: 15000, i_setup: 110000, i_mrr: 10000, i_churn: 0.08, i_run: 3000, i_cost1: 80000, i_floor: 35000, decay: 0.15 },
  Upside: { b_start: 4, b_adds: [4, 12, 22], i_adds: [1, 3, 6], i_start: 12, b_setup: 84000, b_mrr: 8000, b_churn: 0.1, b_run: 1200, b_cost1: 40000, b_floor: 10000, i_setup: 174000, i_mrr: 15000, i_churn: 0.05, i_run: 3000, i_cost1: 70000, i_floor: 25000, decay: 0.2 },
};

const payroll = (m) => (m >= 4 ? 2500 : 0) + (m >= 6 ? 5000 : 0) + (m >= 15 ? 5000 : 0) + (m >= 18 ? 3000 : 0) + (m >= 20 ? 4000 : 0) + (m >= 13 ? 5 * 3500 : 0);
const other = (m) => (m <= 6 ? 3000 : m <= 18 ? 5000 : 8000);

function run(p) {
  let b = 0, i = 0, db = 0, di = 0;
  const rows = [];
  for (let m = 1; m <= 36; m++) {
    const y = Math.floor((m - 1) / 12);
    const bs = p.b_start;
    const nb = m < bs ? 0 : p.b_adds[y] / (12 - (y === 0 ? bs - 1 : 0));
    let ni = 0;
    if (p.i_adds[y] && m >= p.i_start) {
      const st = Math.max(p.i_start, y * 12 + 1);
      ni = p.i_adds[y] / (y * 12 + 12 - st + 1);
    }
    b = b * (1 - p.b_churn / 12) + nb;
    i = i * (1 - p.i_churn / 12) + ni;
    const cb = Math.max(p.b_floor, p.b_cost1 * Math.pow(1 - p.decay, db));
    const ci = Math.max(p.i_floor, p.i_cost1 * Math.pow(1 - p.decay, di));
    db += nb; di += ni;
    const rec = b * p.b_mrr + i * p.i_mrr;
    const setup = nb * p.b_setup + ni * p.i_setup;
    const cr = b * p.b_run + i * p.i_run;
    const cimp = nb * cb + ni * ci;
    const opex = payroll(m) + other(m) + 300 * (b + i) + 0.1 * (nb * p.b_mrr + ni * p.i_mrr) * 12;
    rows.push({ m, y: y + 1, b, i, rec, setup, cr, cimp, opex, net: rec + setup - cr - cimp - opex });
  }
  return rows;
}

function summarise(r) {
  const years = [1, 2, 3].map((y) => {
    const R = r.filter((x) => x.y === y);
    const sum = (k) => R.reduce((a, x) => a + x[k], 0);
    const rec = sum('rec'), st = sum('setup'), cr = sum('cr'), ci = sum('cimp'), op = sum('opex');
    const rev = rec + st, gp = rev - cr - ci, last = R[R.length - 1];
    return { year: 2026 + y, b: Math.round(last.b * 10) / 10, i: Math.round(last.i * 10) / 10, arr: Math.round(last.rec * 12), rev: Math.round(rev), gm: rev ? Math.round((gp / rev) * 100) : null, opex: Math.round(op), ebitda: Math.round(gp - op) };
  });
  let cum = 0, trough = 0, be = null;
  for (const x of r) {
    cum += x.net; trough = Math.min(trough, cum);
    if (be === null && x.m > 12 && x.net > 0) be = x.m;
  }
  let c = 700000;
  const cash700 = r.map((x) => Math.round((c += x.net)));
  return { years, peak: Math.round(-trough), first_profit_month: be, cash700, mrr: r.map((x) => Math.round(x.rec)) };
}

const model = Object.fromEntries(Object.entries(S).map(([k, p]) => [k, summarise(run(p))]));

export const studioControls = {
  brokers: { min: 50, max: 150, step: 10, initial: 100 },
  insurers: { min: 0, max: 150, step: 10, initial: 100 },
  funding: { min: 300, max: 1200, step: 50, initial: 700 },
};

export const studioDefaults = Object.fromEntries(
  Object.entries(studioControls).map(([key, control]) => [key, control.initial]),
);

export function readStudioInputs(query) {
  const scenario = query.get('scenario');
  const assumptions = {};
  for (const [key, { min, max, step, initial }] of Object.entries(studioControls)) {
    const input = query.get(key);
    const value = input === null || input === '' ? initial : Number(input);
    assumptions[key] = Number.isInteger(value) && value >= min && value <= max && (value - min) % step === 0 ? value : initial;
  }
  return { scenario: Object.hasOwn(S, scenario) ? scenario : 'Base', assumptions };
}

function runStudio(scenario, { brokers, insurers }) {
  const preset = S[scenario];
  return run({
    ...preset,
    b_adds: preset.b_adds.map((count) => count * brokers / 100),
    i_adds: preset.i_adds.map((count) => count * insurers / 100),
  });
}

export function simulateStudio(scenario, assumptions) {
  const rows = runStudio(scenario, assumptions);
  const result = summarise(rows);
  return {
    ...result,
    arr: rows.map((row) => Math.round(row.rec * 12)),
    cash: result.cash700.map((value) => value + (assumptions.funding - 700) * 1000),
  };
}

export function getStudioKpis(scenario, assumptions) {
  const rows = runStudio(scenario, assumptions);
  const summary = summarise(rows);
  const cash = summary.cash700.map((value) => value + (assumptions.funding - 700) * 1000);
  const monthLabel = (index) => `${2027 + Math.floor(index / 12)}-${String(index % 12 + 1).padStart(2, '0')}`;
  return {
    months: rows.map((row, index) => {
      const revenue = row.rec + row.setup;
      return [monthLabel(index), Math.round(row.rec * 12), Math.round(revenue),
        revenue ? Math.round((revenue - row.cr - row.cimp) / revenue * 100) : null,
        Math.round(row.net), cash[index], Math.round(row.b * 10) / 10, Math.round(row.i * 10) / 10];
    }),
    years: summary.years.map((row, index) => [row.year, row.arr, row.rev, row.gm, row.ebitda, cash[index * 12 + 11], row.b, row.i]),
    firstProfitableMonth: summary.first_profit_month ? monthLabel(summary.first_profit_month - 1) : null,
  };
}

export default model;
