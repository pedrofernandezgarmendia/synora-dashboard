'use client';
import { useState } from 'react';
import { usd, num } from './fmt';
import { HBars } from './Charts';

export function Head({ eyebrow, title, children }) {
  return (
    <div className="section-head">
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
    </div>
  );
}

export function Stat({ label, value, desc, src, accent }) {
  return (
    <div className="stat">
      <div className="label">{label}</div>
      <div className={`value tnum${accent ? ' accent' : ''}`}>{value}</div>
      {desc && <div className="desc">{desc}</div>}
      {src && <span className="src">{src}</span>}
    </div>
  );
}

/* ---------------- Investor summary ---------------- */
export function Overview({ go }) {
  return (
    <>
      <div className="card dark">
        <span className="pill solid" style={{ display: 'inline-block', marginBottom: 12 }}>Pre-seed 2026</span>
        <h2 style={{ fontSize: 34, lineHeight: 1.1, maxWidth: 820 }}>The AI claims desk for insurance in Latin America</h2>
        <p style={{ fontSize: 17, marginTop: 10, maxWidth: 780 }}>
          AI agents that get health-claim files right the first time, starting with brokers in Ecuador, where we have a pilot brokerage.
        </p>
      </div>

      <div className="grid g4 mt">
        <div className="card"><Stat label="Raising" value="$700K" desc="post-money SAFE, the top of our $400–700K range" /></div>
        <div className="card"><Stat label="Cap" value="$5–8M" desc="9–14% of the company for the round" src="Carta median cap ~$10M for $250K–1M SAFEs" /></div>
        <div className="card"><Stat label="Runway" value="20 months" desc="at zero revenue, from our use-of-funds table" /></div>
        <div className="card"><Stat label="Base case*" value="Feb 2028" accent desc="first profitable month; $1.98M ARR by end-2029" /></div>
      </div>

      <div className="grid g3 mt">
        <div className="card"><Stat label="Demand" value="72%" desc="of insurance leaders rank faster claims processing as a top priority; only 22% have AI in production" src="Roots survey, 242 leaders, 2025" /></div>
        <div className="card"><Stat label="Proof elsewhere" value="3,000+" desc="Brazilian brokers on Segura; 75+ Mexican brokers on Handle. Neither is in Ecuador or focused on health claims" src="NeoFeed; The SaaS News, 2026" /></div>
        <div className="card"><Stat label="Market, bottom-up*" value="$2.4–7.8M" desc="a year in Ecuador at our prices; $220–710M across Latin America" src="Method on the Market tab" /></div>
      </div>

      <div className="grid g2 mt">
        <div className="card">
          <h3>Where we are today</h3>
          <p className="hint" style={{ marginBottom: 12 }}>What is real today, and what the next 90 days must add</p>
          <ul className="list">
            <li><span className="tag done">Done</span>First call with the pilot brokerage, a top-15 broker in Ecuador</li>
            <li><span className="tag done">Done</span>Product narrowed to one agent: health-claim file preparation for brokers</li>
            <li><span className="tag done">Done</span>Price list, three-scenario monthly model and market sizing, with sources</li>
            <li><span className="tag done">Done</span>Demand and competitor research: Handle, Segura, LISA, Osigu, Pace, FurtherAI</li>
            <li><span className="tag open">Open</span>Data agreement and a timed baseline of 50 real claims</li>
            <li><span className="tag open">Open</span>Agent v1 live, with measured savings</li>
            <li><span className="tag open">Open</span>First paid contract at list price, then a second broker</li>
          </ul>
        </div>
        <div className="card">
          <h3>Why we win</h3>
          <p className="hint" style={{ marginBottom: 12 }}>Four things an investor should be able to repeat</p>
          <ul className="list">
            <li><span className="tag proj">Access</span><span>A pilot brokerage inside Ecuador’s top 15, so we build on real claims from day one.</span></li>
            <li><span className="tag proj">Library</span><span>Every broker adds insurer checklists and rules to our library; the next deployment is faster.</span></li>
            <li><span className="tag proj">Price</span><span>Fees capped at 25% of measured savings: the client keeps at least 75% of the gain.</span></li>
            <li><span className="tag proj">Chain</span><span>The same claim file reaches insurers and healthcare providers, so that is where we grow.</span></li>
          </ul>
          <button className="tab" style={{ color: 'var(--accent-ink)', padding: '12px 0 0' }} onClick={() => go('diligence')}>See the investor Q&amp;A →</button>
        </div>
      </div>

      <h3 className="mt2" style={{ fontSize: 18 }}>What the $700K buys</h3>
      <div className="grid g3 mt">
        {[
          ['Month 6', 'Agent live at the pilot brokerage; measured savings; first paid contract'],
          ['Month 12', '3 paying brokers; the second deployment takes fewer engineering hours than the first'],
          ['Month 20', 'First insurers signed; profitable in the base case*; ready for a seed round'],
        ].map(([m, t]) => (
          <div className="card" key={m}><div className="stat"><div className="label">{m}</div><div className="desc" style={{ marginTop: 6, fontSize: 15, color: 'var(--ink)' }}>{t}</div></div></div>
        ))}
      </div>
      <p className="note">* Projections, not results. Targets come from our 90-day plan and base-case model.</p>
    </>
  );
}

/* ---------------- Problem & demand ---------------- */
export function Demand() {
  return (
    <>
      <Head eyebrow="Problem" title="Health claims are assembled by hand, and every mistake costs a client">
        Every link in the chain checks the same documents by hand: invoices, prescriptions, forms. A missing paper sends the file back and delays the refund.
      </Head>
      <div className="grid g3">
        <div className="card"><Stat label="Families" value="5,758" desc="formal complaints against Ecuadorian insurers in 2020–24, mostly denied or partial payments" src="SCVS via Expreso, Dec 2024" /></div>
        <div className="card"><Stat label="Brokers" value="+65%" desc="claims in one year at a top-15 broker (3,533); 59% medical. Claims is its lowest-rated process (69.7% vs 86.4% for sales)" src="UIDE case study, SCVS data 2022" /></div>
        <div className="card"><Stat label="Providers" value="Up to 90%" desc="of some private providers’ bills to Ecuador’s public payer (IESS) objected to in 2026, up from 5–10%" src="Primicias, Jun 2026" /></div>
      </div>

      <div className="mt2">
        <Head eyebrow="Demand" title="Buyers want this now, but most can’t build it themselves" />
      </div>
      <div className="grid g3">
        <div className="card"><Stat label="Priority" value="72%" accent desc="of insurance leaders rank claims processing efficiency as a top priority for the year" src="Roots survey, 242 leaders, 2025" /></div>
        <div className="card"><Stat label="The gap" value="22%" accent desc="have AI in production; the rest lack skills (52%) and clean data (40%)" src="Same survey" /></div>
        <div className="card"><Stat label="The prize" value="13–25%" accent desc="of health payers’ admin costs can be saved with AI and automation" src="McKinsey, 2024 via Becker’s" /></div>
      </div>
      <div className="callout mt">
        <b>Example from Ecuador.</b> A top-15 broker’s own improvement plan calls for a claims upload portal, WhatsApp intake and a CRM. It found only one insurer in the country offering an online reimbursement portal.
        <span className="src" style={{ color: '#a9a4d0' }}>UIDE case study, 2023. Caveat: the survey is mostly US; our pilot must produce the Latin American proof.</span>
      </div>

      <div className="mt2">
        <Head eyebrow="Demand, proven elsewhere" title="Brokers and insurers are already adopting AI agents in Mexico, Brazil and Chile">
          These are comparable companies, not our traction. The point: buyers pay for this, and the Andean region is unserved.
        </Head>
      </div>
      <div className="grid g4">
        <div className="card"><Stat label="Handle · Mexico" value="75+" desc="brokers using its AI agents" src="$6M seed, a16z, Mar 2026" /></div>
        <div className="card"><Stat label="Segura · Brazil" value="3,000+" desc="brokers signed up; insurers pay, brokers use it free" src="R$45M seed, a16z + Kaszek, Apr 2026" /></div>
        <div className="card"><Stat label="LISA · Chile" value="6,000" desc="claims a day automated for insurers, incl. health with Zurich" src="Diario Financiero" /></div>
        <div className="card"><Stat label="LatAm insurtech" value="$90M" desc="raised in H1 2026; 76% went to life and health" src="Digital Insurance Latam via Intellinews" /></div>
      </div>
      <div className="card soft mt"><b>The gap.</b> None of them operates in Ecuador, and none focuses on brokers’ health claims, where we start.</div>

      <div className="mt2">
        <Head eyebrow="Why now" title="AI got cheap, health cover is growing, and data rules now bite" />
      </div>
      <div className="grid g3">
        <div className="card"><Stat label="Technology" value="9–900×" desc="yearly fall in AI model prices for the same performance; reading messy Spanish documents is now cheap" src="Epoch AI, 2025" /></div>
        <div className="card"><Stat label="Volume" value="+7.9%" desc="Ecuador’s prepaid health in 2025 ($828M, 1.68M members); Colombia’s health premiums grew 21%" src="Vistazo; Fasecolda" /></div>
        <div className="card"><Stat label="Regulation" value="$454K" desc="first data-protection fines in Ecuador, Dec 2025; buyers need compliant vendors" src="ECIJA" /></div>
      </div>
      <p className="note">Two years ago, agentic AI was nearly absent from Latin American insurtech. Today 18 companies specialise in it (Digital Insurance Latam, Jul 2026).</p>
    </>
  );
}

/* ---------------- Market ---------------- */
function Slider({ label, value, set, min, max, step, show }) {
  return (
    <div className="ctrl">
      <label>{label}<output>{show(value)}</output></label>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} />
    </div>
  );
}
export { Slider };

export function Market() {
  const [brokers, setBrokers] = useState(40);
  const [fee, setFee] = useState(5000);
  const [members, setMembers] = useState(1.68);
  const [pmpm, setPmpm] = useState(0.1);
  const brokerRev = brokers * fee * 12;
  const insurerRev = members * 1e6 * pmpm * 12;
  const ecu = brokerRev + insurerRev;
  const latam = ecu * 91;
  const share = 1975274 / ecu;
  return (
    <>
      <Head eyebrow="Market, bottom-up" title="Ecuador is our lab: $2.4–7.8M a year at our prices">
        We size from our own price list rather than from premiums alone, then cross-check with the top-down view. Move the sliders to test the assumptions.
      </Head>
      <div className="grid g2">
        <div className="card">
          <h3>Ecuador, bottom-up calculator</h3>
          <div className="controls mt">
            <Slider label="Brokers large enough to buy" value={brokers} set={setBrokers} min={10} max={80} step={1} show={(v) => v} />
            <Slider label="Monthly run fee per broker" value={fee} set={setFee} min={3000} max={10000} step={500} show={usd} />
            <Slider label="Prepaid-health members covered" value={members} set={setMembers} min={0} max={1.68} step={0.04} show={(v) => `${v.toFixed(2)}M`} />
            <Slider label="Price per member per month" value={pmpm} set={setPmpm} min={0.05} max={0.15} step={0.01} show={(v) => `$${v.toFixed(2)}`} />
          </div>
          <p className="note">Defaults: about 40 brokers (ranked by SCVS commissions), our $3–10K run fee, Ecuador’s 1.68M prepaid-health members (ACESS, Feb 2026), our $0.05–0.15 per member price.</p>
        </div>
        <div className="card">
          <h3>Result*</h3>
          <div className="grid g2 mt">
            <Stat label="Ecuador, a year" value={usd(ecu)} accent desc={`${usd(brokerRev)} brokers + ${usd(insurerRev)} insurers`} />
            <Stat label="Latin America" value={usd(latam)} desc="Ecuador × 91, the ratio of regional to Ecuadorian premiums" />
          </div>
          <div className="mt">
            <HBars fmt={usd} rows={[
              { label: 'Brokers (run fees)', value: brokerRev },
              { label: 'Insurers (per member)', value: insurerRev, color: 'var(--s3)' },
            ]} />
          </div>
          <div className="card soft mt" style={{ padding: 14 }}>
            Our base case reaches <b>$1.98M ARR by 2029*</b>, about <b>{Math.round(share * 100)}%</b> of this Ecuador market. Holding that pace needs a second country, such as Peru or Colombia.
          </div>
        </div>
      </div>

      <div className="grid g3 mt">
        <div className="card"><Stat label="Ecuador, bottom-up*" value="$2.4–7.8M" desc="~40 brokers × $3–10K a month, plus 1.68M members × $0.05–0.15" /></div>
        <div className="card"><Stat label="Latin America, bottom-up*" value="$220–710M" desc="Ecuador × 91 ($215.1B ÷ $2.37B of premiums)" src="MAPFRE Economics, 2024" /></div>
        <div className="card"><Stat label="Top-down*" value="$0.3–1.8B" desc="all insurance-operations automation in LatAm; the bottom-up figure overlaps its low half" /></div>
      </div>

      <div className="mt2">
        <Head eyebrow="Ecuador" title="A small, concentrated market with a large health segment" />
      </div>
      <div className="grid g4">
        <div className="card"><Stat label="Premiums" value="$2.37B" desc="in 2025, just 1.8% of GDP (up 5.7%)" src="El Comercio, Oct 2026" /></div>
        <div className="card"><Stat label="Insurers" value="28" desc="the top 10 hold about 80% of premiums" src="Primicias; Anuario Latam" /></div>
        <div className="card"><Stat label="Brokers" value="359" desc="active broker agencies, of 701 registered; ranks 10–15 earn $2.9–3.5M in commissions" src="SCVS data, 2022" /></div>
        <div className="card"><Stat label="Prepaid health" value="$828M" desc="revenue in 2025; 1.68M affiliates" src="Vistazo; ACESS" /></div>
      </div>
      <p className="note">The 2026 minimum wage is $482 a month, so our value case counts capacity, retention and speed, not only staff hours (see Business model).</p>
    </>
  );
}

/* ---------------- Go-to-market ---------------- */
export function GoToMarket() {
  const ranking = [
    ['Claims file preparation (health first)', 42, 'Daily volume; insurer rules shared by all brokers; no coverage decisions'],
    ['Renewal preparation', 38, 'Clear value and simple rules, but seasonal'],
    ['Commission reconciliation', 37, 'Easy to price; small path to expand'],
    ['Insurer-side pre-adjudication', 37, 'Biggest budgets; slowest to sell; LISA already there'],
    ['WhatsApp service agent', 35, 'Frequent but low willingness to pay'],
    ['Group-policy endorsements', 35, 'Depends on each insurer’s system'],
    ['Collections follow-up', 34, 'Useful, little to set us apart'],
    ['Policy comparison', 31, 'Low frequency; ambiguous wording; errors reach the client'],
  ];
  return (
    <>
      <Head eyebrow="Go-to-market" title="How we capture the demand: land brokers, then let insurers pay to scale">
        One narrow product, sold where we have access, then carried up the chain the claim file already travels: brokers → insurers → healthcare providers.
      </Head>
      <div className="card dark">
        <div className="chain">
          <span className="node on">Brokers · 2027</span><span className="arrow">→</span>
          <span className="node">Insurers & prepaid-health firms · 2028</span><span className="arrow">→</span>
          <span className="node">Healthcare providers · later</span>
        </div>
        <p style={{ marginTop: 12 }}>The same claim file moves through all three. Brokers prepare it, insurers adjudicate it, providers bill against it. We mention insurers and providers as where we grow, not as what we build now.</p>
      </div>
      <div className="grid g3 mt">
        {[
          ['1 · Land · 2027', 'Ecuador’s top 40 brokers', 'Founder-led sales, with our pilot brokerage’s measured savings as the reference. Map + one claims workflow + monthly run fee.', 'Goal: 3 paying brokers'],
          ['2 · Expand · 2028', 'Insurers pay to equip their brokers', 'Sell to the 28 insurers and ~20 prepaid-health firms that receive our files and see their quality first-hand. One contract opens many brokers, as Segura shows in Brazil.', 'Goal: first 2 insurers'],
          ['3 · Scale · 2028–29', 'Follow insurers to Colombia and Peru', 'Multinationals in Ecuador, such as Chubb and MAPFRE, also operate next door. Same file, same rules engine. Colombia’s health premiums grew 21% in 2025.', 'Goal: second country live'],
        ].map(([k, t, d, g]) => (
          <div className="card" key={k}>
            <div className="stat"><div className="label">{k}</div></div>
            <h3 style={{ marginTop: 6 }}>{t}</h3>
            <p style={{ color: 'var(--ink-2)', fontSize: 14 }}>{d}</p>
            <p style={{ marginTop: 10 }}><span className="tag proj">{g}</span></p>
          </div>
        ))}
      </div>
      <div className="grid g2 mt">
        <div className="card soft"><b>Why it compounds.</b> Every broker we add grows our library of insurer checklists and rules, so the next deployment is faster. Ecuador’s brokers all file with the same 28 insurers.</div>
        <div className="card soft"><b>Beyond the Andes, later.</b> Argentina’s prepaid-health market is a possible next conversation: OMINT ranks fifth by members there (fourth including corporate members). We list it as an option, not a plan.<span className="src">Forbes Argentina, May 2026</span></div>
      </div>

      <div className="mt2">
        <Head eyebrow="Choosing the first agent" title="Claims file preparation scores highest; policy comparison scores lowest">
          Scored 1–5 on ten criteria: pain, frequency, willingness to pay, ROI, feasibility, regulation, competition, repeatability, speed to pilot, expansion. We re-score with pilot data after 90 days.
        </Head>
      </div>
      <div className="card table-scroll">
        <table>
          <thead><tr><th>Use case</th><th className="r">Score /50</th><th style={{ width: '22%' }}></th><th>Why</th></tr></thead>
          <tbody>
            {ranking.map(([u, s, w], i) => (
              <tr key={u} className={i === 0 ? 'hl' : ''}>
                <td>{u}</td><td className="r">{s}</td>
                <td><div className="bar-track"><div className="bar-fill" style={{ width: `${(s / 50) * 100}%`, background: i === 0 ? 'var(--accent)' : 'var(--s4)' }} /></div></td>
                <td>{w}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="note">Decision rule: if the pilot shows more than ~150 policy comparisons a month and fewer than 100 claims, we switch the order.</p>
      </div>
    </>
  );
}
