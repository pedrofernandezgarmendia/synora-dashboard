import { FUNDS, MARKET, PRICING } from "./deck";

export const fmtUsd = (n: number, digits = 0) =>
  `${n < 0 ? "-" : ""}US$${Math.abs(n).toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits })}`;

/** Compact: US$1.2M, US$340K, US$1.8B */
export function fmtCompact(n: number) {
  const a = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (a >= 1e9) return `${sign}US$${trim(a / 1e9)}B`;
  if (a >= 1e6) return `${sign}US$${trim(a / 1e6)}M`;
  if (a >= 1e3) return `${sign}US$${trim(a / 1e3)}K`;
  return `${sign}US$${Math.round(a)}`;
}
const trim = (x: number) => (x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(2)).replace(/\.0+$|(\.\d*[1-9])0+$/, "$1");

export const pct = (n: number, d = 0) => `${(n * 100).toFixed(d)}%`;

// ---------------------------------------------------------------- market
export function operatingCostPool(premiums: number, opex: number) {
  return premiums * opex;
}
/** Annual revenue we could charge = premiums × operating cost share × savings share × fee. */
export function marketRevenue(premiums: number, opex: number, savings: number, fee: number) {
  return premiums * opex * savings * fee;
}
export function marketRange(premiums: number) {
  return {
    low: marketRevenue(premiums, MARKET.opexLow, MARKET.savingsLow, MARKET.feeCap),
    high: marketRevenue(premiums, MARKET.opexHigh, MARKET.savingsHigh, MARKET.feeCap),
  };
}
export const totalMembers = () => MARKET.members.reduce((a, m) => a + m.n, 0);
export function healthModule(pricePerMember: number) {
  return totalMembers() * pricePerMember * 12;
}

// ---------------------------------------------------------------- customer ROI
export function customerRoi(adminCost: number, savingsShare: number, feeShare: number, programCost: number) {
  const gross = adminCost * savingsShare;
  const fee = gross * feeShare;
  const net = gross - fee;
  const roi = programCost > 0 ? net / programCost : 0;
  return { gross, fee, net, roi, paybackMonths: net > 0 ? (programCost / net) * 12 : Infinity };
}

// ---------------------------------------------------------------- engagement economics
export function brokerYearOne(runMonths: number) {
  const low = PRICING.map.low + PRICING.buildBroker.low + PRICING.runBroker.low * runMonths;
  const high = PRICING.map.high + PRICING.buildBroker.high + PRICING.runBroker.high * runMonths;
  return { low, high };
}
export function insurerYearOne() {
  const members = PRICING.insurerMembers;
  const runLow = members * PRICING.runInsurerPerMember.low;
  const runHigh = members * PRICING.runInsurerPerMember.high;
  const m = PRICING.insurerMonthsLive;
  return {
    low: PRICING.map.low + PRICING.buildInsurer.low + runLow * m,
    high: PRICING.map.high + PRICING.buildInsurer.high + runHigh * m,
    recurringLow: runLow * 12,
    recurringHigh: runHigh * 12,
  };
}
export const runCost = () => PRICING.runCostPerMonth.hosting + PRICING.runCostPerMonth.support;

export function ltvCac(o: { runPrice: number; lifetimeMonths: number; cac: number; oneOffMargin: number }) {
  const rc = runCost();
  const monthlyGp = o.runPrice - rc;
  const ltv = monthlyGp * o.lifetimeMonths + o.oneOffMargin;
  return {
    monthlyGp,
    grossMargin: o.runPrice > 0 ? monthlyGp / o.runPrice : 0,
    ltv,
    ratio: o.cac > 0 ? ltv / o.cac : Infinity,
    paybackMonths: monthlyGp > 0 ? Math.max(0, (o.cac - o.oneOffMargin) / monthlyGp) : Infinity,
  };
}

// ---------------------------------------------------------------- runway simulator
export type RunwayInputs = {
  raise: number;
  burnScale: number; // 1 = plan
  includeRevenue: boolean;
  mapFee: number;
  buildFee: number;
  runFee: number;
  customers: number; // paying customers by month 12 (1–6)
  recurringShare: number; // share of customers that go recurring (0–1)
  months: number;
};

/** Monthly burn from the plan: run-rate per phase, plus the one-off spend implied by the "spent by" column. */
export function burnSchedule(months: number, scale: number) {
  const out: number[] = [];
  for (let m = 1; m <= months; m++) {
    const phase = FUNDS.phases.find((p) => m >= p.from && m <= p.to) ?? FUNDS.phases[FUNDS.phases.length - 1];
    let burn = phase.burnMid;
    if (m === 1) {
      const first = FUNDS.phases[0];
      const oneOff = first.spentMid - first.burnMid * 3; // implied by ~US$81K spent in months 1-3
      burn += oneOff;
    }
    out.push(burn * scale);
  }
  return out;
}

/** Customers sign on a fixed schedule drawn from the milestones: 1 by M3, 2 by M6, 3 by M12, then more if requested. */
function signMonths(n: number) {
  const base = [3, 6, 10, 13, 16, 19];
  return base.slice(0, n);
}

export function runwaySim(i: RunwayInputs) {
  const burn = burnSchedule(i.months, i.burnScale);
  const signs = i.includeRevenue ? signMonths(i.customers) : [];
  const rows: { month: number; burn: number; revenue: number; net: number; cash: number; mrr: number }[] = [];
  let cash = i.raise;
  let broke: number | null = null;
  signs.forEach((_, idx) => idx);
  for (let m = 1; m <= i.months; m++) {
    let revenue = 0;
    let mrr = 0;
    signs.forEach((s, idx) => {
      if (m === s) revenue += i.mapFee; // map fee at signing
      if (m === s + 2) revenue += i.buildFee; // build billed two months later
      const recurring = idx < Math.round(signs.length * i.recurringShare);
      if (recurring && m >= s + 4) {
        revenue += i.runFee; // recurring starts once the workflow is live
        mrr += i.runFee;
      }
    });
    const net = revenue - burn[m - 1];
    cash += net;
    if (cash < 0 && broke === null) broke = m;
    rows.push({ month: m, burn: Math.round(burn[m - 1]), revenue: Math.round(revenue), net: Math.round(net), cash: Math.round(cash), mrr: Math.round(mrr) });
  }
  const totalBurn = burn.reduce((a, b) => a + b, 0);
  const totalRevenue = rows.reduce((a, r) => a + r.revenue, 0);
  const last = rows[rows.length - 1];
  return { rows, broke, totalBurn, totalRevenue, endCash: last.cash, endMrr: last.mrr, arr: last.mrr * 12 };
}

// ---------------------------------------------------------------- SAFE and returns
export function safeOwnership(raise: number, cap: number) {
  return raise / cap;
}
/** Value of a post-money SAFE stake at exit, after later dilution (seed, Series A, option pool: one blended input). */
export function safeReturn(raise: number, cap: number, exitValue: number, laterDilution: number) {
  const own = safeOwnership(raise, cap);
  const proceeds = own * (1 - laterDilution) * exitValue;
  return { own, proceeds, multiple: raise > 0 ? proceeds / raise : 0 };
}
