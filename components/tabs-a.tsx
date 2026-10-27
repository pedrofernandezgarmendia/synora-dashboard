"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  ASK, COMPANY, HOW_STEPS, LOOP, MARKET, MILESTONES, PRICING, PROBLEM, START_LINE, TAGLINE, WHY_NOW,
} from "@/lib/deck";
import {
  brokerYearOne, customerRoi, fmtCompact, fmtUsd, healthModule, insurerYearOne, ltvCac, marketRange, marketRevenue, pct, runCost, totalMembers,
} from "@/lib/model";
import { Callout, Card, Section, Slider, Source, Stat, Tag } from "./ui";

const C = { teal: "#0f766e", slate: "#94a3b8", blue: "#1d4ed8", amber: "#b45309", light: "#5eead4" };

/* ============================================================================================ */
export function SummaryTab({ goto }: { goto: (id: string) => void }) {
  const latam = marketRange(MARKET.premiumsLatam);
  const ec = marketRange(MARKET.premiumsEcuador);
  const ins = insurerYearOne();
  const own = { low: ASK.low / ASK.capHigh, high: ASK.high / ASK.capLow };
  return (
    <>
      <section className="hero">
        <p className="eyebrow">Pre-seed 2026 · {COMPANY} (placeholder name)</p>
        <h2 className="hero-title">{TAGLINE}</h2>
        <p className="hero-sub">{START_LINE}</p>
        <div className="pills">
          <Tag tone="good">Raising {fmtCompact(ASK.low)}–{fmtCompact(ASK.high)} · {ASK.instrument}</Tag>
          <Tag>Cap {fmtCompact(ASK.capLow)}–{fmtCompact(ASK.capHigh)}</Tag>
          <Tag>{pct(own.low)}–{pct(own.high)} of the company</Tag>
        </div>
      </section>

      <section className="kpis">
        <Stat label="Revenue pool, Latin America" value={`${fmtCompact(latam.low)}–${fmtCompact(latam.high)}`} note="a year, at up to 25% of measured savings" />
        <Stat label="Revenue pool, Ecuador (start)" value={`${fmtCompact(ec.low)}–${fmtCompact(ec.high)}`} note="a year, same ratios on US$2.23B premiums" />
        <Stat label="Year one, 100K-member insurer" value={`${fmtCompact(ins.low)}–${fmtCompact(ins.high)}`} note={`then ${fmtCompact(ins.recurringLow)}–${fmtCompact(ins.recurringHigh)} a year`} tone="neutral" />
        <Stat label="Runway" value="12–20 months" note="US$400K to the seed milestone; US$700K at zero revenue" tone="neutral" />
      </section>

      <Section title="Where we are today" />
      <section className="grid">
        <Card title="Status" sub="What is real today, and what is still to be added">
          <ul className="plain">
            <li><Tag tone="good">Done</Tag> First call held with the pilot brokerage; mapping its processes.</li>
            <li><Tag tone="good">Done</Tag> Pricing, cost model, market chain and sources written down with ranges.</li>
            <li><Tag tone="warn">Open</Tag> Signed pilot or letter of intent, data access and a named sponsor.</li>
            <li><Tag tone="warn">Open</Tag> Measured savings from the first company map (today a hypothesis of 12–34%).</li>
            <li><Tag tone="warn">Open</Tag> Roles, time commitment and equity split for each founder.</li>
          </ul>
          <button type="button" className="link" onClick={() => goto("diligence")}>See the full diligence view →</button>
        </Card>
        <Card title="Why we win" sub="The four things an investor should be able to repeat">
          <ol className="plain num">
            <li><b>Access.</b> A family-run, top-15 Ecuadorian brokerage, a door other vendors do not have.</li>
            <li><b>A loop.</b> Every company mapped feeds a process library; a repeat map costs ~US$8.5K against ~US$12K.</li>
            <li><b>Aligned price.</b> Fees capped at 25% of measured savings, so the customer keeps at least 75% of the gain.</li>
            <li><b>Whole chain.</b> The same product works for client, broker, insurer and provider, in every line.</li>
          </ol>
        </Card>
      </section>

      <Section title="The problem" />
      <section className="grid3">
        {PROBLEM.map((p) => (
          <div key={p.value} className="card big">
            <p className="big-num">{p.value}</p>
            <p className="big-text">{p.text}</p>
            <Source>{p.src}</Source>
          </div>
        ))}
      </section>

      <Section title="Why now" />
      <div className="card">
        <ul className="plain">{WHY_NOW.map((w) => <li key={w}>{w}</li>)}</ul>
      </div>

      <Section title="Twelve-month targets" />
      <section className="kpis">
        <Stat label="Agent workflows live" value={String(MILESTONES.rows[2].m12)} note={`from ${MILESTONES.rows[2].m6} at month 6`} />
        <Stat label="Paying customers" value={String(MILESTONES.rows[3].m12)} note="brokers and insurers" />
        <Stat label="On recurring contracts" value={String(MILESTONES.rows[4].m12)} note="two of the three" />
        <Stat label="Monthly recurring revenue" value={MILESTONES.mrr.m12} note="at month 12" tone="neutral" />
      </section>
      <Callout title="Reading this dashboard">
        The first tabs summarise the business plan from the pre-seed deck. Ranges are estimates unless a source is shown. The “Pilot simulation” tab uses
        <b> synthetic data</b> to show what the product could report; it is not pilot results.
      </Callout>
    </>
  );
}

/* ============================================================================================ */
function heat(v: number, max: number) {
  return `rgba(15, 118, 110, ${Math.min(0.85, Math.max(0.08, v / max))})`;
}

export function MarketTab() {
  const [opex, setOpex] = useState(0.075);
  const [sav, setSav] = useState(0.23);
  const [fee, setFee] = useState(0.25);
  const [price, setPrice] = useState(0.1);

  const latam = marketRange(MARKET.premiumsLatam);
  const ec = marketRange(MARKET.premiumsEcuador);
  const chain = [
    { step: "Premiums", low: MARKET.premiumsLatam, high: MARKET.premiumsLatam },
    { step: "Operating cost", low: MARKET.premiumsLatam * MARKET.opexLow, high: MARKET.premiumsLatam * MARKET.opexHigh },
    { step: "Savings pool", low: MARKET.premiumsLatam * MARKET.opexLow * MARKET.savingsLow, high: MARKET.premiumsLatam * MARKET.opexHigh * MARKET.savingsHigh },
    { step: "Our fee", low: latam.low, high: latam.high },
  ];
  const opexGrid = [0.05, 0.075, 0.1];
  const savGrid = [0.12, 0.2, 0.28, 0.34];
  const gridMax = marketRevenue(MARKET.premiumsLatam, 0.1, 0.34, MARKET.feeCap);
  const members = MARKET.members.map((m) => ({ country: m.country, members: m.n / 1e6 }));
  const hm = { low: healthModule(MARKET.pricePerMemberLow), high: healthModule(MARKET.pricePerMemberHigh), at: healthModule(price) };

  return (
    <>
      <Callout title="How we size it">
        We size the market from what insurers spend <b>running operations</b>, not from their software budget:
        premiums × operating cost × share we can save × our fee. The savings share is a hypothesis; each company map measures it.
      </Callout>

      <Section title="Sizing chain, Latin America" />
      <section className="grid">
        <Card title="From premiums to our revenue pool" sub="US$ a year, log scale. Premiums → operating cost (5–10%) → savings pool (12–34%) → our fee (up to 25%)">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chain} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="step" fontSize={11} interval={0} />
              <YAxis scale="log" domain={[1e8, 3e11]} fontSize={12} tickFormatter={(v) => fmtCompact(v)} allowDataOverflow />
              <Tooltip formatter={(v: number) => fmtCompact(v)} />
              <Legend />
              <Bar dataKey="low" name="Low case" fill={C.slate} radius={[4, 4, 0, 0]} />
              <Bar dataKey="high" name="High case" fill={C.teal} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Try your own assumptions" sub="Move the sliders; the deck's ranges are the defaults' bounds">
          <div className="sliders">
            <Slider label="Insurer operating cost, % of premiums" value={opex} min={0.03} max={0.15} step={0.005} onChange={setOpex} format={(v) => pct(v, 1)} hint="Deck: 5–10% (estimate, to be checked against filings)" />
            <Slider label="Share of that cost agents can save" value={sav} min={0.05} max={0.45} step={0.01} onChange={setSav} format={(v) => pct(v)} hint="Deck: 12–34% (hypothesis)" />
            <Slider label="Our fee, % of savings" value={fee} min={0.05} max={0.25} step={0.01} onChange={setFee} format={(v) => pct(v)} hint="Deck: never above 25%" />
          </div>
          <div className="mini-kpis">
            <div><span>Latin America</span><b>{fmtCompact(marketRevenue(MARKET.premiumsLatam, opex, sav, fee))}</b></div>
            <div><span>Ecuador</span><b>{fmtCompact(marketRevenue(MARKET.premiumsEcuador, opex, sav, fee))}</b></div>
            <div><span>Savings pool, LatAm</span><b>{fmtCompact(MARKET.premiumsLatam * opex * sav)}</b></div>
          </div>
        </Card>
        <Card title="Sensitivity: Latin America revenue pool at a 25% fee" sub="Rows: insurer operating cost as % of premiums. Columns: share of cost saved" wide>
          <div className="heat-wrap">
            <table className="heat">
              <thead><tr><th /> {savGrid.map((s) => <th key={s}>{pct(s)} saved</th>)}</tr></thead>
              <tbody>
                {opexGrid.map((o) => (
                  <tr key={o}>
                    <th>{pct(o, 1)} opex</th>
                    {savGrid.map((s) => {
                      const v = marketRevenue(MARKET.premiumsLatam, o, s, MARKET.feeCap);
                      return <td key={s} style={{ background: heat(v, gridMax) }}>{fmtCompact(v)}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      <Section title="Where we start: Ecuador" />
      <section className="kpis">
        <Stat label="Premiums written, 2024" value="US$2.23B" note="Expreso, citing Fedeseg" tone="neutral" />
        <Stat label="Claims paid, 2024" value="US$916M" note={`${pct(MARKET.claimsPaidEcuador / MARKET.premiumsEcuador)} of premiums (derived)`} tone="neutral" />
        <Stat label="Revenue pool, Ecuador" value={`${fmtCompact(ec.low)}–${fmtCompact(ec.high)}`} note="a year, same ratios" />
        <Stat label="Pilot brokerage commissions" value="US$2.5–3.5M" note="a year; ranked #10–13 by the regulator" tone="neutral" />
      </section>

      <Section title="Health alone: members times price" />
      <section className="grid">
        <Card title="Private health members, millions" sub="Brazil (ANS), Argentina (SSS), Ecuador (ACESS), 2026">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={members} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="country" fontSize={12} />
              <YAxis fontSize={12} unit="M" />
              <Tooltip formatter={(v: number) => `${v.toFixed(1)}M`} />
              <Bar dataKey="members" name="Members" radius={[4, 4, 0, 0]}>
                {members.map((_, i) => <Cell key={i} fill={i === 2 ? C.teal : C.slate} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <Source>{(totalMembers() / 1e6).toFixed(1)}M members in total. Ecuador highlighted: where we start.</Source>
        </Card>
        <Card title="Per-module health revenue" sub="Members × price per member per month × 12">
          <Slider label="Price per member per month" value={price} min={0.03} max={0.2} step={0.005} onChange={setPrice} format={(v) => `US$${v.toFixed(3)}`} hint="Deck: US$0.05–0.15, never above 25% of measured savings" />
          <div className="mini-kpis">
            <div><span>At this price</span><b>{fmtCompact(hm.at)}</b></div>
            <div><span>Deck low</span><b>{fmtCompact(hm.low)}</b></div>
            <div><span>Deck high</span><b>{fmtCompact(hm.high)}</b></div>
          </div>
          <Source>This is one module in one line (health). Life, auto, property and corporate lines add to it.</Source>
        </Card>
      </section>
    </>
  );
}

/* ============================================================================================ */
export function EconomicsTab() {
  const [adminCost, setAdminCost] = useState(1_000_000);
  const [savings, setSavings] = useState(0.23);
  const [fee, setFee] = useState(0.15);
  const [program, setProgram] = useState(60000);

  const [runPrice, setRunPrice] = useState(5000);
  const [life, setLife] = useState(36);
  const [cac, setCac] = useState(10000);
  const [oneOff, setOneOff] = useState(15000);

  const roi = customerRoi(adminCost, savings, fee, program);
  const lc = ltvCac({ runPrice, lifetimeMonths: life, cac, oneOffMargin: oneOff });
  const broker = brokerYearOne(6);
  const insurer = insurerYearOne();

  const unit = [
    { job: "Map", priceLow: PRICING.map.low, priceHigh: PRICING.map.high, costLow: 6900, costHigh: 17300 },
    { job: "Build, first broker workflow", priceLow: PRICING.buildBroker.low, priceHigh: PRICING.buildBroker.high, costLow: 26000, costHigh: 52000 },
    { job: "Build, later workflows", priceLow: PRICING.buildBroker.low, priceHigh: PRICING.buildBroker.high, costLow: 13000, costHigh: 26000 },
  ];
  const yearOne = [
    { name: "Broker (6 months live)", low: broker.low, high: broker.high },
    { name: "100K-member insurer", low: insurer.low, high: insurer.high },
  ];
  const mapCost = HOW_STEPS.slice(0, 2).map((s) => ({ step: s.step, low: s.low, high: s.high }));
  const learning = [
    { map: "First brokerage map", cost: LOOP.firstMapCost },
    { map: "Repeat brokerage map", cost: LOOP.repeatMapCost },
  ];
  const midMapPrice = (PRICING.map.low + PRICING.map.high) / 2;

  return (
    <>
      <Section title="Price list and cost to us" />
      <div className="card table-card">
        <div className="table-wrap">
          <table className="data text-left">
            <thead>
              <tr><th>Job</th><th>What they get</th><th>Price</th><th>Our cost</th><th>Gross margin at the midpoint</th></tr>
            </thead>
            <tbody>
              <tr><td>Map</td><td>40–80 interviews + process map</td><td>US$16K–24K<br /><small>{PRICING.map.note}</small></td><td>US$7K–17K<br /><small>first map ~US$12K, repeat ~US$8.5K</small></td><td>{pct((midMapPrice - LOOP.firstMapCost) / midMapPrice)} first · {pct((midMapPrice - LOOP.repeatMapCost) / midMapPrice)} repeat</td></tr>
              <tr><td>Build, broker</td><td>Agents built into their systems</td><td>US$26K–60K</td><td>US$26K–52K first; later ~half</td><td>{pct((43000 - 39000) / 43000)} first · {pct((43000 - 19500) / 43000)} later</td></tr>
              <tr><td>Build, insurer</td><td>Agents built into their systems</td><td>US$40K–150K</td><td>Not yet costed</td><td>To measure</td></tr>
              <tr><td>Run, broker</td><td>Agents doing the work, every month</td><td>US$3K–10K a month</td><td>~{fmtUsd(runCost())} a month<br /><small>US$500 hosting + US$1.4K support</small></td><td>{pct((3000 - runCost()) / 3000)}–{pct((10000 - runCost()) / 10000)}</td></tr>
              <tr><td>Run, insurer</td><td>Per member per month</td><td>US$0.05–0.15 a member<br /><small>US$5K–15K a month at 100K members</small></td><td>~{fmtUsd(runCost())} a month<br /><small>plus AI cost per file, measured once live</small></td><td>{pct((5000 - runCost()) / 5000)}–{pct((15000 - runCost()) / 15000)}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <Source>Margins at the midpoint are derived from the deck's ranges: map price US$20K; broker build price US$43K vs cost US$39K first, US$19.5K later. AI cost per file is excluded until measured.</Source>

      <Section title="Year-one revenue per customer" />
      <section className="grid">
        <Card title="Year-one revenue, low to high case" sub="Map + one workflow + months live. Broker: 6 months live. Insurer: 7 months live, 100K members">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={yearOne} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" fontSize={12} />
              <YAxis fontSize={12} tickFormatter={(v) => fmtCompact(v)} />
              <Tooltip formatter={(v: number) => fmtUsd(v)} />
              <Legend />
              <Bar dataKey="low" name="Low case" fill={C.slate} radius={[4, 4, 0, 0]} />
              <Bar dataKey="high" name="High case" fill={C.teal} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <Source>Insurer: US$91K–279K in year one, then US$60K–180K a year (deck). Broker figures are derived from the same price list.</Source>
        </Card>
        <Card title="How a company map is costed" sub="Cost to us per step, low and high (US$)">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={mapCost} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="step" fontSize={12} />
              <YAxis fontSize={12} tickFormatter={(v) => fmtCompact(v)} />
              <Tooltip formatter={(v: number) => fmtUsd(v)} />
              <Legend />
              <Bar dataKey="low" name="Low" fill={C.slate} radius={[4, 4, 0, 0]} />
              <Bar dataKey="high" name="High" fill={C.teal} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <Source>Mapping adds up to US$6.9K–17.3K: interviews US$1.25K–2.2K, review and scoring US$4K–12K, hosting US$150–600, travel US$1.5K–2.5K.</Source>
        </Card>
        <Card title="The loop makes each map cheaper" sub="Cost to us of a brokerage map (estimate)">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={learning} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="map" fontSize={12} />
              <YAxis fontSize={12} tickFormatter={(v) => fmtCompact(v)} />
              <Tooltip formatter={(v: number) => fmtUsd(v)} />
              <Bar dataKey="cost" name="Cost" radius={[4, 4, 0, 0]}>
                <Cell fill={C.slate} /><Cell fill={C.teal} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <Source>{pct(1 - LOOP.repeatMapCost / LOOP.firstMapCost)} lower on the second map. Target: company 2 in half the engineer-hours.</Source>
        </Card>
        <Card title="Four ways to pay" sub="Same product, different commercial structure">
          <ul className="plain">
            {PRICING.models.map((m) => (
              <li key={m.name}><b>{m.name}</b> <span className="muted">({m.note})</span></li>
            ))}
          </ul>
          <Source>Success-based fees are a share of measured savings, capped at 25%.</Source>
        </Card>
      </section>

      <Section title="Customer ROI calculator" />
      <section className="grid">
        <Card title="What a customer gains" sub="Fee = share of measured savings; the customer keeps the rest">
          <div className="sliders">
            <Slider label="Annual admin cost in scope" value={adminCost} min={250000} max={10000000} step={50000} onChange={setAdminCost} format={fmtCompact} hint="Deck example: US$1M of admin cost" />
            <Slider label="Savings from agents" value={savings} min={0.05} max={0.45} step={0.01} onChange={setSavings} format={(v) => pct(v)} hint="Deck: 12–34% (hypothesis, measured per customer)" />
            <Slider label="Our fee, % of savings" value={fee} min={0.05} max={0.25} step={0.01} onChange={setFee} format={(v) => pct(v)} hint="Capped at 25%" />
            <Slider label="One-off program cost (map + build)" value={program} min={20000} max={300000} step={5000} onChange={setProgram} format={fmtCompact} hint="Insurer example: map US$16K–24K + build US$40K–150K" />
          </div>
        </Card>
        <Card title="Result for the customer" sub="Annual, after our fee">
          <div className="mini-kpis">
            <div><span>Gross savings</span><b>{fmtCompact(roi.gross)}</b></div>
            <div><span>Our fee</span><b>{fmtCompact(roi.fee)}</b></div>
            <div><span>Customer keeps</span><b>{fmtCompact(roi.net)}</b></div>
            <div><span>First-year ROI on the program</span><b>{roi.roi.toFixed(1)}x</b></div>
            <div><span>Payback</span><b>{Number.isFinite(roi.paybackMonths) ? `${roi.paybackMonths.toFixed(1)} months` : "n/a"}</b></div>
          </div>
          <Source>Deck check: on US$1M of admin cost, 12–34% savings is US$120K–340K a year and our fee tops out at US$30K–85K.</Source>
        </Card>
      </section>

      <Section title="Our unit economics" />
      <section className="grid">
        <Card title="Recurring contract: lifetime value vs cost to win" sub="Assumptions are inputs to test; they are not results">
          <div className="sliders">
            <Slider label="Run fee, per month" value={runPrice} min={3000} max={15000} step={250} onChange={setRunPrice} format={fmtUsd} hint="Brokers US$3K–10K · insurers US$5K–15K at 100K members" />
            <Slider label="Customer lifetime, months" value={life} min={12} max={72} step={6} onChange={setLife} format={(v) => `${v}`} hint="Assumption: not yet observed" />
            <Slider label="Cost to win a customer (CAC)" value={cac} min={0} max={60000} step={1000} onChange={setCac} format={fmtUsd} hint="Founder-led and relationship-led today; this will rise" />
            <Slider label="One-off margin (map + build)" value={oneOff} min={-10000} max={60000} step={1000} onChange={setOneOff} format={fmtUsd} hint="From the margin table above" />
          </div>
        </Card>
        <Card title="Output" sub={`Run cost to us: ${fmtUsd(runCost())} a month (hosting + support)`}>
          <div className="mini-kpis">
            <div><span>Run gross margin</span><b>{pct(lc.grossMargin)}</b></div>
            <div><span>Monthly gross profit</span><b>{fmtUsd(lc.monthlyGp)}</b></div>
            <div><span>Lifetime gross profit</span><b>{fmtCompact(lc.ltv)}</b></div>
            <div><span>LTV / CAC</span><b>{Number.isFinite(lc.ratio) ? `${lc.ratio.toFixed(1)}x` : "n/a (CAC 0)"}</b></div>
            <div><span>CAC payback</span><b>{!Number.isFinite(lc.paybackMonths) ? "n/a" : lc.paybackMonths === 0 ? "Covered by one-off margin" : `${lc.paybackMonths.toFixed(1)} months`}</b></div>
          </div>
          <Source>AI cost per file is excluded until measured once live; it will lower the run margin.</Source>
        </Card>
      </section>
    </>
  );
}
