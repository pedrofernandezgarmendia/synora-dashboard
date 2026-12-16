'use client';
import { Head } from './sections1';

/* ---------------- Plan & team ---------------- */
export function PlanTeam() {
  const team = [
    ['Tomás Borja Madero', 'Co-founder', 'Co-runs an AI implementation firm. IE BBA; president, IE AI and Investment Clubs'],
    ['Juan Pablo Barrios Gómez', 'Co-founder', 'Co-runs an AI implementation firm. IE BBA'],
    ['Yash Semlani', 'CTO', 'Lead engineer on a document-AI build for a logistics client. Harvard'],
    ['Agustín Borja', 'Co-founder', 'Economics, Madrid; finance master’s, New York'],
    ['Pedro Fernandez', 'Co-founder', 'President, IE NYC AI & Analytics Club. Founder, Santander X Explorer finalist. MSc Business Analytics & AI; IE Economics'],
  ];
  const proof = [
    ['Live agent', '≥6 weeks on real claims', 'Works outside a demo'],
    ['Measured savings', '≥4× the monthly fee', 'Proves our prices with data'],
    ['Paid contract', 'Pilot broker signs at our list price', 'A paying client is evidence'],
    ['Second broker', 'Signed on the same agent', 'Strongest repeatability signal'],
    ['Hours per client', 'Broker 2 below 60% of broker 1', 'Product, not consulting'],
    ['Insurer interest', 'One prepaid-health firm in talks', 'Opens the bigger market'],
  ];
  const kpis = [
    ['Claims processed by the agent', 'Volume and share of the broker’s claims'],
    ['File returned by insurer', 'Share of files sent back for missing documents, before vs after'],
    ['Turnaround to submission', 'Hours from client message to a complete file'],
    ['Measured savings ÷ fee', 'Must stay at or above 4×'],
    ['Engineering hours per new broker', 'Core, configuration and integration, logged per client'],
    ['MRR and paying clients', 'Brokers and insurers on recurring contracts'],
  ];
  return (
    <>
      <Head eyebrow="Next 90 days" title="90 days from data to a second paying broker">
        By Venture Day we can show one agent, two brokers and measured savings, not a plan. Targets, not results.
      </Head>
      <div className="steps">
        {[
          ['Weeks 1–2 · Baseline', 'Data agreement with the brokerage (consent, retention, no training on client data); time 50 real claims.', 'Done: “before” numbers logged'],
          ['Weeks 3–7 · Build v1', 'Intake, sorting, insurer checklists and an approval screen.', 'Done: ≥90% correct on 200 past claims'],
          ['Weeks 8–10 · Run it', 'Alongside the staff; measure hours, returns and turnaround.', 'Done: ≥50 live claims'],
          ['Weeks 11–13 · Sell', 'Paid contract at list price; pitch 10 more brokers.', 'Done: second broker signed'],
        ].map(([t, d, g], i) => (
          <div className="step" key={t}><div className="n">{i + 1}</div><h4>{t}</h4><p>{d}</p><p style={{ marginTop: 8 }}><span className="tag proj">{g}</span></p></div>
        ))}
      </div>

      <div className="grid g2 mt">
        <div className="card table-scroll">
          <h3>What we show at Venture Day</h3>
          <table className="mt">
            <thead><tr><th>Proof point</th><th>Target</th><th>Why it counts</th></tr></thead>
            <tbody>{proof.map((p) => <tr key={p[0]} className={p[0] === 'Second broker' ? 'hl' : ''}><td>{p[0]}</td><td>{p[1]}</td><td>{p[2]}</td></tr>)}</tbody>
          </table>
        </div>
        <div className="card table-scroll">
          <h3>What we report every month</h3>
          <table className="mt">
            <thead><tr><th>Metric</th><th>Definition</th></tr></thead>
            <tbody>{kpis.map((k) => <tr key={k[0]}><td>{k[0]}</td><td>{k[1]}</td></tr>)}</tbody>
          </table>
        </div>
      </div>

      <div className="mt2">
        <Head eyebrow="Team" title="We have the access and the engineering to use it" />
      </div>
      <div className="grid g3">
        {team.map(([n, r, d]) => (
          <div className="card person" key={n}>
            <div className="avatar">{n.split(' ').map((w) => w[0]).slice(0, 2).join('')}</div>
            <h3>{n}</h3>
            <div className="role">{r}</div>
            <p>{d}</p>
          </div>
        ))}
        <div className="card dark"><div className="stat"><div className="label">First hire</div><div className="value" style={{ fontSize: 22 }}>A claims-operations lead in Quito</div></div></div>
      </div>
    </>
  );
}

/* ---------------- Diligence ---------------- */
const QA = [
  ['Is there real demand, or just a nice idea?', 'Strong outside Ecuador, to be proven inside it',
    '72% of insurance leaders rank claims efficiency as a top priority and only 22% have AI in production (Roots, 2025). Handle has 75+ Mexican brokers, Segura 3,000+ Brazilian brokers, LISA automates 6,000 claims a day in Chile. In Ecuador, a top-15 broker’s own plan calls for exactly this, and complaints about claims reached 5,758 in 2020–24.',
    'Measured savings and a paid contract at the pilot brokerage.'],
  ['Why would brokers pay $3–10K a month in a low-wage market?', 'Open: the pilot must prove it',
    'Claims hours alone will not cover a $5K fee at Ecuadorian wages. The value case adds hours across workflows, capacity without new hires and commission kept when refunds are fast. Our 25% cap means we only charge where savings are at least 4× the fee.',
    'Savings ≥4× the fee, measured across every workflow at the pilot.'],
  ['Why not Handle, or a Brazilian player moving north?', 'Medium',
    'Handle (Mexico) and Segura (Brazil) prove the model but are not in Ecuador or focused on brokers’ health claims. We start inside a top-15 Ecuadorian brokerage and build an insurer-rules library for the Andean market.',
    'A second Ecuadorian broker signed on the same agent.'],
  ['Is this a services business or a software business?', 'Open',
    'The first deployment is services-heavy. The model assumes delivery cost falls from ~$45K to ~$15K per new broker as the rules library grows, and ~70% recurring margin at $5K a month.',
    'Broker 2 in under 60% of broker 1’s engineering hours.'],
  ['What happens when the agent gets a file wrong?', 'Designed in',
    'The agent never decides coverage or payment. A person approves every file before it is sent, and we report the share of files approved without edits and returns from insurers.',
    '≥90% correct on 200 past claims before going live.'],
  ['What are the data-protection exposures?', 'Designed in, needs counsel',
    'Health documents are sensitive data under Ecuador’s data-protection law, which issued its first fines ($454K) in December 2025. The data agreement covers consent, retention and no training on client data, with audit logs.',
    'Signed data agreement and a local counsel memo.'],
  ['How concentrated is the plan on one brokerage?', 'Fully, at the start',
    'Deliberately. The 90-day plan ends with a second paying broker; the 12-month target is 3 paying brokers; insurers follow from 2028.',
    'Name the next 10 brokers to pitch, with dates.'],
  ['How big can this get?', 'Estimate',
    'Ecuador is $2.4–7.8M a year at our prices; Latin America $220–710M bottom-up and $0.3–1.8B top-down. The base case reaches $1.98M ARR by 2029, which needs a second country.',
    'Second-country plan via insurers present in Ecuador and Colombia or Peru.'],
  ['Why a post-money SAFE at a $5–8M cap?', 'Decided range',
    '$700K at a $5–8M cap is 9–14%. Carta’s 2025 median cap for $250K–1M SAFEs is ~$10M, mostly US companies with revenue, so our range is conservative for a pre-revenue company.',
    'Fix the cap and any discount or MFN terms before the first investor call.'],
];
const RISKS = [
  ['Savings don’t reach 4× the fee', 'Measure every workflow; start at the $3K entry fee if needed; re-score the first agent at 90 days.'],
  ['Slow sales pace', 'Raise $700K, not $400K; the conservative case needs ~$1.0M, so track signings monthly.'],
  ['Agent errors on claim files', 'Human approval on every file; accuracy gate before going live.'],
  ['Data-protection obligations', 'Data agreement, minimisation, retention policy, audit logs, local counsel.'],
  ['Well-funded entrant (Handle, Segura) moves into the Andes', 'Speed: two Ecuadorian brokers and an insurer-rules library within a year.'],
  ['Vendor dependency on AI models', 'Keep prompts, rules library and evaluation sets portable across providers.'],
];
const ROOM = [
  ['Pre-seed deck with sources', true], ['Price list and three-scenario model', true], ['Market sizing, bottom-up and top-down', true],
  ['Competitor map (Handle, Segura, LISA, Osigu, Pace, FurtherAI)', true], ['Use of funds and runway', true],
  ['Signed data agreement with the pilot brokerage', false], ['Baseline: 50 timed claims', false], ['Measured savings from the pilot', false],
  ['Paid contract or letter of intent', false], ['Entity, cap table and SAFE terms', false], ['Data-protection memo from local counsel', false],
];
export function Diligence() {
  return (
    <>
      <Head eyebrow="Diligence" title="The questions investors will ask, answered honestly">
        Each answer is tagged by how strong the evidence is today, with the next proof point that would close it.
      </Head>
      <div className="card">
        {QA.map(([q, tag, a, next]) => (
          <details className="qa" key={q}>
            <summary><span style={{ flex: 1 }}>{q}</span><span className={`tag ${tag.startsWith('Open') ? 'open' : 'proj'}`}>{tag}</span></summary>
            <div className="body">{a}<div className="next"><b>Next proof point:</b> {next}</div></div>
          </details>
        ))}
      </div>
      <div className="grid g2 mt">
        <div className="card table-scroll">
          <h3>Risks and what we do about them</h3>
          <table className="mt"><thead><tr><th>Risk</th><th>Mitigation</th></tr></thead>
            <tbody>{RISKS.map((r) => <tr key={r[0]}><td>{r[0]}</td><td>{r[1]}</td></tr>)}</tbody></table>
        </div>
        <div className="card">
          <h3>Data room</h3>
          <ul className="list mt">{ROOM.map(([t, d]) => <li key={t}><span className={`tag ${d ? 'done' : 'open'}`}>{d ? 'Ready' : 'To add'}</span>{t}</li>)}</ul>
        </div>
      </div>
    </>
  );
}

/* ---------------- Sources ---------------- */
const SRC = [
  ['Market', [
    ['MAPFRE Economics: LatAm premiums $215.1B, 2024', 'https://www.laestrella.com.pa/economia/aseguradoras-de-america-latina-crecieron-58-y-alcanzaron-215100-millones-en-primas-CD17365421'],
    ['El Comercio: Ecuador premiums 2025', 'https://www.elcomercio.com/lideres/mercado-asegurador-ecuatoriano-tiene-margen-de-crecimiento-en-la-region/'],
    ['Primicias: 28 insurers in Ecuador', 'https://www.primicias.ec/economia/seguros-lavado-activos-uafe-superintendencia-companias-130479/'],
    ['UIDE broker case study (SCVS data)', 'https://repositorio.uide.edu.ec/bitstream/37000/6451/1/UIDE-Q-TMGIS-2023-1.PDF'],
    ['Vistazo: prepaid health 2025', 'https://www.vistazo.com/negocios/sectores/2026-07-02-sector-medicina-prepagada-crecio-ecuador-GJ11092172'],
    ['Fasecolda: Colombia 2025', 'https://www.fasecolda.com/wp-content/uploads/COMUNICADO-2026-CIFRAS-FINAL.pdf'],
    ['Forbes Argentina: OMINT market position, May 2026', 'https://www.forbesargentina.com/negocios/el-negocio-crece-incluso-crisis-prepagas-ahora-apuntan-mascotas-n91661'],
  ]],
  ['Demand and why now', [
    ['Expreso: 5,758 complaints', 'https://www.expreso.ec/actualidad/economia/seguro-privado-salud-ecuador-beneficio-calvario-223632.html'],
    ['Primicias: IESS objections to provider bills', 'https://www.primicias.ec/sociedad/iess-prestadores-externos-seguridad-social-pagos-hospitales-auditorias-afiliados-salud-publica-125918/'],
    ['Roots survey via FF News', 'https://ffnews.com/newsarticle/survey-82-of-insurance-leaders-name-ai-a-top-business-imperative-but-most-struggle-to-deploy-solutions/'],
    ['McKinsey via Becker’s Payer', 'https://www.beckerspayer.com/?p=12068'],
    ['Epoch AI: inference price trends', 'https://epoch.ai/blog/llm-inference-price-trends'],
    ['ECIJA: first data-protection fines in Ecuador', 'https://www.ecija.com/actualidad-insights/primeras-sanciones-por-vulneracion-de-datos-en-ecuador/'],
  ]],
  ['Competitors and funding', [
    ['The SaaS News: Handle', 'https://www.thesaasnews.com/news/handle-raises-6-million-in-seed-round'],
    ['NeoFeed: Segura', 'https://neofeed.com.br/startups/andreessen-horowitz-e-kaszek-investem-na-segura-a-startup-que-pretende-levar-ia-para-os-corretores/en/'],
    ['Diario Financiero: LISA', 'https://www.df.cl/df-lab/innovacion-y-startups/chilena-lisa-insurtech-llega-a-mexico-con-su-solucion-para-automatizar-la'],
    ['Intellinews: LatAm insurtech funding', 'https://www.intellinews.com/latin-america-insurtech-start-ups-swell-as-90mn-funding-rebounds-456502/'],
    ['Coverager: FurtherAI', 'https://coverager.com/furtherai-raises-25-million/'],
    ['Carta: State of Pre-Seed 2025', 'https://carta.com/data/state-of-pre-seed-2025/'],
  ]],
];
export function Sources() {
  return (
    <>
      <Head eyebrow="Sources" title="Where the numbers come from">
        Every figure on this dashboard comes from a source below or from our monthly three-scenario model on the team’s price list.
      </Head>
      <div className="grid g3">
        {SRC.map(([h, items]) => (
          <div className="card" key={h}>
            <h3>{h}</h3>
            <ul className="list mt">{items.map(([t, u]) => <li key={u}><a href={u} target="_blank" rel="noreferrer">{t}</a></li>)}</ul>
          </div>
        ))}
      </div>
      <div className="card mt">
        <h3>Model assumptions</h3>
        <p className="hint" style={{ marginTop: 6 }}>
          Base: first paying broker May 2027; 3 / 8 / 14 new brokers a year at $60K one-time plus $5K a month; insurers 0 / 2 / 4 from March 2028 at $110K plus $10K a month;
          churn 15% brokers, 8% insurers; running cost $1.5K per broker a month; delivery cost $45K per broker falling 15% per deployment to $15K.
          Conservative: 2 / 5 / 8 brokers at $42K plus $3K a month. Upside: 4 / 12 / 22 brokers at $84K plus $8K a month.
          Team costs are the same in all cases; founders unpaid through 2027, then $3.5K each a month. Comparable-company figures are theirs, not ours.
          Also used: Pace (FinTech Global), Osigu (FinTech Futures), Intercom pricing and Ecuador’s 2026 minimum wage (El Diario).
        </p>
      </div>
    </>
  );
}
