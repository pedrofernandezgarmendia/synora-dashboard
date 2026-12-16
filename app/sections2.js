'use client';
import { useState } from 'react';
import { usd, pct } from './fmt';
import { Head, Stat, Slider } from './sections1';
import { LineChart, BarChart, Legend, HBars } from './Charts';
import model from './model';
import ExplainArr from './ExplainArr';

export function Product() {
  const comps = [
    ['Handle', 'AI agents for broker operations', 'Mexico · $6M seed (a16z), 2026', 'High: closest'],
    ['Segura', 'WhatsApp AI for brokers; insurers pay', 'Brazil · R$45M seed (a16z, Kaszek)', 'Medium'],
    ['LISA Insurtech', 'AI claims agent for insurers', 'Chile, Mexico, Colombia · ~$3.5M', 'High with insurers'],
    ['Osigu', 'Health claims and payment rails', 'LatAm · $25M + $10M', 'Medium; possible partner'],
    ['Pace', '“Agentic workforce” for insurers', 'US · $46M Series B', 'Low; proves demand'],
    ['FurtherAI', 'AI workspace + embedded engineers', 'US · $25M (a16z)', 'Low; our template'],
  ];
  return (
    <>
      <Head eyebrow="Solution" title="An AI agent that prepares brokers’ health-claim files so they’re complete the first time">
        We keep the product this narrow on purpose: one workflow, one agent, run every month. A person approves every file.
      </Head>
      <div className="steps">
        {[
          ['Client sends', 'Invoices, prescriptions and forms arrive by WhatsApp or email.'],
          ['Agent checks', 'Sorts every document and checks it against that insurer’s checklist.'],
          ['Broker approves', 'The file is ready in minutes; a person signs it off.'],
          ['Sent and tracked', 'Submitted to the insurer and followed until it’s paid.'],
        ].map(([t, d], i) => (
          <div className="step" key={t}><div className="n">{i + 1}</div><h4>{t}</h4><p>{d}</p></div>
        ))}
      </div>
      <div className="callout mt">
        <b>Demo for Venture Day:</b> a client sends an invoice by WhatsApp → the agent flags a missing form against that insurer’s checklist → the packet is ready in under two minutes → the broker approves.
      </div>
      <div className="grid g3 mt">
        <div className="card"><h3>Guardrail</h3><p className="hint">The agent never decides coverage or payment; it makes sure the file is right. That keeps us out of adjudication.</p></div>
        <div className="card"><h3>Data protection</h3><p className="hint">Health documents are sensitive data under Ecuador’s data-protection law. Consent, retention limits, audit logs and no training on client data are built in.</p></div>
        <div className="card"><h3>How we deliver</h3><p className="hint">Map the workflow with short interviews, build the agent in the client’s channels, run it for a monthly fee. The same Map, Build and Run steps, aimed at one workflow.</p></div>
      </div>

      <div className="mt2">
        <Head eyebrow="Competition" title="Funded AI agents for insurance exist in the US, Mexico and Brazil; none works inside Andean brokers and insurers" />
      </div>
      <div className="card table-scroll">
        <table>
          <thead><tr><th>Company</th><th>What it does</th><th>Where, funding</th><th>Threat to us</th></tr></thead>
          <tbody>
            {comps.map((c) => (
              <tr key={c[0]}><td><b>{c[0]}</b></td><td>{c[1]}</td><td>{c[2]}</td><td>{c[3]}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="note">Also relevant: Notch ($30M Series A, “AI operating system” for insurance), Alaffia ($55M Series B), Harper ($46.8M), Conexia (health payer platform in Colombia and Argentina) and Sona8 (YC), whose voice agents produce process maps. The interview method can be copied; our access cannot.</p>
      </div>
      <div className="grid g2 mt">
        <div className="card soft"><b>Our wedge.</b> Access inside Ecuadorian and Andean insurers through a top-15 brokerage, plus an insurer-rules library that grows with every client.</div>
        <div className="card soft"><b>“Why not Handle?”</b> Health-claims depth, insurer-side mapping, and the Andean region, where Handle is not present. Handle proves brokers will pay for agents.</div>
      </div>
    </>
  );
}

export function Economics() {
  const [fee, setFee] = useState(5000);
  const [claims, setClaims] = useState(294);
  const [mins, setMins] = useState(45);
  const [cost, setCost] = useState(1000);
  const [otherH, setOtherH] = useState(400);
  const [hires, setHires] = useState(4);
  const [kept, setKept] = useState(12500);
  const [mix, setMix] = useState('target');
  const applyMix = (m) => {
    setMix(m);
    if (m === 'claims') { setOtherH(0); setHires(0); setKept(0); }
    else { setOtherH(400); setHires(4); setKept(12500); }
  };
  const hourly = cost / 160;
  const vClaims = (claims * mins) / 60 * hourly;
  const vOther = otherH * hourly;
  const vHires = hires * cost;
  const total = vClaims + vOther + vHires + kept;
  const need = fee * 4;
  const deploy = Array.from({ length: 14 }, (_, k) => Math.round(Math.max(15000, 45000 * Math.pow(0.85, k))));
  return (
    <>
      <Head eyebrow="Business model" title="Our existing price list, capped by the savings we measure">
        These are the team’s prices, unchanged. The 25% cap is backed by McKinsey’s 13–25% admin-savings estimate for health payers.
      </Head>
      <div className="grid g3">
        <div className="card"><Stat label="1 · Map" value="$16–24K" desc="one-time, per company: $8K plus $200 per interview; credited to the build" /></div>
        <div className="card"><Stat label="2 · Build" value="$26–60K" desc="per workflow for brokers; $40–150K for insurers. Configured, integrated and tested" /></div>
        <div className="card"><Stat label="3 · Run" value="$3–10K" desc="a month per broker. Insurers: $0.05–0.15 per member a month" /></div>
      </div>
      <div className="grid g3 mt">
        <div className="card dark"><Stat label="Price cap" value="≤25%" desc="of measured savings: our fee never goes above it" /></div>
        <div className="card"><Stat label="Base case per broker*" value="$60K + $5K/mo" desc="one-time plus monthly; ~70% recurring margin" /></div>
        <div className="card"><Stat label="Delivery cost*" value="$45K → $15K" desc="per new broker, falling 15% per deployment as the rules library grows" /></div>
      </div>

      <div className="grid g2 mt">
        <div className="card">
          <h3>What the pilot has to prove</h3>
          <p className="hint">Our 25% rule sets the bar: fee ÷ 25% = monthly savings the client must see. The pilot measures each source of value below.</p>
          <div className="seg mt">
            <button aria-pressed={mix === 'target'} onClick={() => applyMix('target')}>Target mix</button>
            <button aria-pressed={mix === 'claims'} onClick={() => applyMix('claims')}>Claims hours only</button>
          </div>
          <div className="controls mt">
            <div className="ctrl"><label>Monthly run fee</label>
              <div className="seg">{[3000, 5000, 10000].map((f) => <button key={f} aria-pressed={fee === f} onClick={() => setFee(f)}>{usd(f)}{f === 3000 ? ' entry' : f === 5000 ? ' base' : ' large'}</button>)}</div>
            </div>
            <Slider label="Claims a month" value={claims} set={setClaims} min={50} max={1500} step={10} show={(v) => v} />
            <Slider label="Staff minutes saved per claim" value={mins} set={setMins} min={10} max={90} step={5} show={(v) => `${v} min`} />
            <Slider label="Loaded cost per admin, a month" value={cost} set={setCost} min={600} max={2500} step={50} show={usd} />
            <Slider label="Hours saved on other workflows, a month" value={otherH} set={setOtherH} min={0} max={600} step={10} show={(v) => `${v} h`} />
            <Slider label="Hires avoided as volume grows" value={hires} set={setHires} min={0} max={6} step={1} show={(v) => v} />
            <Slider label="Commission retained, a month" value={kept} set={setKept} min={0} max={20000} step={500} show={usd} />
          </div>
          <p className="note">A top-15 broker handled ~294 claims a month in 2022 (UIDE case study). 45 minutes and $1,000 loaded cost are our assumptions. The target mix is illustrative, not measured: ~400 hours on renewals, comparisons and endorsements; 4 hires avoided as volume grows; and ~5% of a top-15 broker’s monthly commissions kept through faster refunds.</p>
        </div>
        <div className="card">
          <h3>Does the fee hold?</h3>
          <div className="grid g2 mt">
            <Stat label="Savings to show" value={usd(need)} desc={`a month, for a ${usd(fee)} fee`} />
            <Stat label={mix === 'target' ? 'Target value' : 'Value shown'} value={usd(total)} accent desc={total >= need ? 'covers the fee at ≤25%' : `${usd(need - total)} to find elsewhere`} />
          </div>
          <div className="mt">
            <HBars fmt={usd} rows={[
              { label: 'Claims hours', value: vClaims },
              { label: 'Other workflows', value: vOther, color: 'var(--s3)' },
              { label: 'Hires avoided', value: vHires, color: 'var(--s2)' },
              { label: 'Commission retained', value: kept, color: 'var(--s4)' },
              { label: 'Needed for the fee', value: need, color: 'var(--deep)' },
            ]} />
          </div>
          <div className="card soft mt" style={{ padding: 14 }}>
            Ecuadorian wages are low (minimum $482 a month), so claims hours alone will not carry a $5K fee. The pilot must measure every source of value: hours across workflows, capacity without new hires, and commission kept when refunds are fast and files complete.
          </div>
        </div>
      </div>

      <div className="card mt">
        <h3>Delivery cost per new broker*</h3>
        <p className="hint">Model assumption: the first deployment costs ~$45K to deliver and falls 15% per deployment to a $15K floor. Tracking engineering hours per client proves or disproves this.</p>
        <BarChart labels={deploy.map((_, i) => `#${i + 1}`)} series={[{ name: 'Cost to deliver', color: 'var(--accent)', values: deploy }]} yFmt={(v) => usd(v)} height={260} width={1000} />
      </div>
    </>
  );
}

const SC = [['Conservative', 'var(--s2)'], ['Base', 'var(--s1)'], ['Upside', 'var(--s3)']];
const months = Array.from({ length: 36 }, (_, i) => {
  const d = new Date(2027, i, 1);
  return d.toLocaleString('en-US', { month: 'short' }) + ' ’' + String(d.getFullYear()).slice(2);
});

export function Financials() {
  const [sc, setSc] = useState('Base');
  const [raise, setRaise] = useState(700000);
  const [cap, setCap] = useState(6500000);
  const s = model[sc];
  const own = raise / cap;
  const funds = [
    ['Months 1–3', '$18–19K', '~$81K', 'Setup (~$25K one-off), data agreement, baseline, agent v1'],
    ['Months 4–12', '~$32K', '$370–385K', 'Claims-ops lead in Quito, first engineer, pilot run, first sales'],
    ['Months 13–20', '~$36K', '$660–675K', 'Second engineer, LatAm sales, first insurer deals'],
  ];
  return (
    <>
      <Head eyebrow="Financials" title="At our prices, the base case is profitable from early 2028; the risk is sales pace">
        Monthly three-scenario model, Jan 2027 to Dec 2029, on the team’s price list. All projections, not results. The swing between cases is how many clients sign at these prices.
      </Head>
      <div className="row" style={{ marginBottom: 14 }}>
        <div className="seg">{SC.map(([n]) => <button key={n} aria-pressed={sc === n} onClick={() => setSc(n)}>{n}</button>)}</div>
        <span className="note" style={{ marginTop: 0 }}>
          {sc === 'Base' && 'First broker May 2027; 3 / 8 / 14 new brokers a year at $60K + $5K a month; insurers from 2028.'}
          {sc === 'Conservative' && '2 / 5 / 8 brokers from July 2027 at $42K + $3K a month, with $2K a month running cost per workflow.'}
          {sc === 'Upside' && '4 / 12 / 22 brokers at $84K + $8K a month and an insurer within 12 months: a ceiling, not a plan.'}
        </span>
      </div>
      <div className="grid g4">
        <div className="card">
          <Stat label="ARR, end-2029*" value={usd(s.years[2].arr, 2)} accent />
          <ExplainArr key={sc} scenario={sc} />
        </div>
        <div className="card"><Stat label="Revenue 2029*" value={usd(s.years[2].rev, 2)} /></div>
        <div className="card"><Stat label="First profitable month*" value={s.first_profit_month ? new Date(2027, s.first_profit_month - 1, 1).toLocaleString('en-US', { month: 'short', year: 'numeric' }) : 'Not by 2029'} /></div>
        <div className="card"><Stat label="Peak cash need*" value={usd(s.peak)} desc={sc === 'Conservative' ? 'why we raise the top of our range' : 'mapping and build fees arrive up front'} /></div>
      </div>
      <div className="card mt table-scroll">
        <table>
          <thead><tr><th>{sc} case, US$*</th><th className="r">2027</th><th className="r">2028</th><th className="r">2029</th></tr></thead>
          <tbody>
            <tr><td>Clients at year end (brokers / insurers)</td>{s.years.map((y) => <td className="r" key={y.year}>{y.b} / {y.i}</td>)}</tr>
            <tr><td>Revenue (incl. mapping and builds)</td>{s.years.map((y) => <td className="r" key={y.year}>{usd(y.rev)}</td>)}</tr>
            <tr><td>Gross margin</td>{s.years.map((y) => <td className="r" key={y.year}>{y.gm}%</td>)}</tr>
            <tr><td>Operating costs</td>{s.years.map((y) => <td className="r" key={y.year}>{usd(y.opex)}</td>)}</tr>
            <tr className="hl"><td>Operating profit / loss</td>{s.years.map((y) => <td className="r" key={y.year}>{usd(y.ebitda)}</td>)}</tr>
            <tr><td>ARR at year end</td>{s.years.map((y) => <td className="r" key={y.year}>{usd(y.arr)}</td>)}</tr>
          </tbody>
        </table>
      </div>
      <div className="grid g2 mt">
        <div className="card">
          <h3>Cash balance after a $700K raise*</h3>
          <Legend items={SC.map(([n, c]) => ({ name: n, color: c, line: true }))} />
          <LineChart labels={months} labelEvery={6} yFmt={(v) => usd(v)} refY={0}
            series={SC.map(([n, c]) => ({ name: n, color: c, values: model[n].cash700 }))} />
          <p className="note">The conservative case goes below zero in month 27 (Mar 2029), which is why $700K, not $400K, and why we track sales pace.</p>
        </div>
        <div className="card">
          <h3>Monthly recurring revenue*</h3>
          <Legend items={SC.map(([n, c]) => ({ name: n, color: c, line: true }))} />
          <LineChart labels={months} labelEvery={6} yFmt={(v) => usd(v)}
            series={SC.map(([n, c]) => ({ name: n, color: c, values: model[n].mrr }))} />
          <p className="note">Same team costs in all cases: Quito claims-ops lead, two engineers, implementation specialist, LatAm sales; founders unpaid through 2027.</p>
        </div>
      </div>

      <div className="mt2">
        <Head eyebrow="The ask" title="Raising $700K on a post-money SAFE">
          $5–8M cap, 9–14% for the round. $700K gives the 20 months our use-of-funds table shows; $400K would be nearly spent by month 12, before a seed can close.
        </Head>
      </div>
      <div className="grid g2">
        <div className="card table-scroll">
          <h3>Use of funds, no revenue</h3>
          <table className="mt">
            <thead><tr><th>Phase</th><th className="r">Burn a month</th><th className="r">Spent by the end</th><th>What it buys</th></tr></thead>
            <tbody>{funds.map((f) => <tr key={f[0]}><td>{f[0]}</td><td className="r">{f[1]}</td><td className="r">{f[2]}</td><td>{f[3]}</td></tr>)}</tbody>
          </table>
          <p className="note">From our deck’s use-of-funds table. Months 1–3 show ~$81K against ~$56K of monthly burn; the ~$25K difference is one-off setup. Any revenue extends the runway.</p>
        </div>
        <div className="card">
          <h3>Round calculator</h3>
          <div className="controls mt">
            <Slider label="Raise" value={raise} set={setRaise} min={400000} max={700000} step={25000} show={usd} />
            <Slider label="Post-money cap" value={cap} set={setCap} min={5000000} max={8000000} step={250000} show={(v) => usd(v, 2)} />
          </div>
          <div className="grid g2 mt">
            <Stat label="Investors own" value={pct(own, 1)} accent />
            <Stat label="Runway at zero revenue" value={raise >= 660000 ? '~20 months' : `~${Math.max(12, Math.min(19, Math.round(12 + (raise - 377500) / 36000)))} months`} />
          </div>
          <p className="note">Carta’s 2025 median cap for $250K–1M SAFEs is ~$10M, mostly US companies with revenue; our $5–8M range sits below it.</p>
        </div>
      </div>
    </>
  );
}
