// Content ported from the "Pre-seed Deck 2026 (revised)" artifact. "Synora" stands in for [Company].
// Figures are ranges and estimates unless a source is shown.

export const COMPANY = "Synora";
export const TAGLINE =
  "AI agents that take the back-and-forth out of insurance claims, so brokers and insurers keep more margin.";
export const START_LINE = "We start with health at an Ecuadorian brokerage and work across every line.";

export const PROBLEM = [
  { value: "2–3 h", text: "to compare policies for one client at our pilot brokerage", src: "Pilot brokerage scoping, 2026" },
  { value: "US$916M", text: "in claims paid by Ecuador's insurers in 2024, every one a file someone had to check", src: "Expreso, citing Fedeseg, Feb 2025" },
  { value: "Up to 90%", text: "of Ecuadorian providers' bills to the public payer (IESS) objected to, at the high end", src: "Primicias, Jun 2026" },
];

export const PRODUCT = [
  { title: "Voice agents map it, top-down", text: "ElevenLabs voice agents interview every level, from leadership to the front desk, with questions tuned for brokers and insurers. Every process, handoff and rule goes into the company brain, scored for what agents can run and what it is worth." },
  { title: "Coding agents build it with their IT team", text: "Coding agents and our engineers write the top-scored workflows inside the systems the company already uses, working alongside its IT team. A person signs off anything that moves money." },
];

export const HOW_STEPS = [
  { step: "1 · Interview", text: "Voice agents interview the company top-down. A consultant helps shape the questions.", costLabel: "US$250–700", costNote: "voice minutes for 40–80 interviews, plus US$1K–1.5K for the interview method", low: 1250, high: 2200 },
  { step: "2 · Map", text: "Processes, handoffs and rules go into the company brain on our own cloud, scored.", costLabel: "US$4K–12K", costNote: "our team's review and scoring, plus US$150–600 hosting and US$1.5K–2.5K travel", low: 5650, high: 15100 },
  { step: "3 · Build", text: "Coding agents and our engineers build the top workflows with the IT team.", costLabel: "US$26K–52K", costNote: "first workflow; later ones target half the engineer-hours", low: 26000, high: 52000 },
  { step: "4 · Run", text: "Agents run the work; a person signs off anything that moves money.", costLabel: "~US$2K a month", costNote: "per live workflow, plus AI cost per file, measured once live", low: 1900, high: 1900 },
];

export const LOOP = {
  nodes: ["Interviews (top-down, every level)", "Company brain (every process, scored)", "Workflows live (built with their IT team)", "Process library (patterns and workflows we reuse)"],
  points: [
    { title: "Know-how in, from day one", text: "Interview questions tuned for brokers and insurers, shaped with an industry consultant." },
    { title: "Training data out, every time", text: "Each company adds process patterns and working workflows to our library." },
    { title: "Cheaper with each map", text: "A repeat brokerage map costs us ~US$8.5K against ~US$12K for the first (estimate). Target: company 2 in half the engineer-hours." },
  ],
  firstMapCost: 12000,
  repeatMapCost: 8500,
};

export const CHAIN = [
  { who: "Client", does: "Quotes, policy comparison, renewals, claim intake", start: false },
  { who: "Broker", does: "Placement, issuance, endorsements, claim files, commissions", start: true },
  { who: "Insurer", does: "Authorizations, claim checks, refunds, payments", start: true },
  { who: "Healthcare provider", does: "Billing, objections and payment follow-up", start: false },
];

export const ACCESS = [
  { k: "Why others can't", v: "Insurers here don't open their operations to outsiders. We come in through a family relationship: Agustín's family runs our pilot brokerage." },
  { k: "The pilot brokerage", v: "Top-15 in Ecuador, ranked #10–13 by the regulator, about US$2.5–3.5M a year in commissions. It sells every line: health, life, cars, corporate, personal." },
  { k: "Where we are today", v: "Talking to the brokerage; first call held, mapping its processes. [To add: signed pilot or letter of intent, data access, named sponsor.]" },
  { k: "Each map speeds the next", v: "Processes repeat across the region, so every company we map makes the next one faster to build." },
  { k: "Beyond Ecuador", v: "We can also speak with an Argentine private health insurer about the idea." },
];

export const MARKET = {
  premiumsLatam: 215.1e9,
  premiumsEcuador: 2.23e9,
  claimsPaidEcuador: 916e6,
  opexLow: 0.05,
  opexHigh: 0.1,
  savingsLow: 0.12,
  savingsHigh: 0.34,
  feeCap: 0.25,
  pricePerMemberLow: 0.05,
  pricePerMemberHigh: 0.15,
  members: [
    { country: "Brazil", n: 53.2e6, src: "ANS" },
    { country: "Argentina", n: 6.8e6, src: "SSS" },
    { country: "Ecuador", n: 1.7e6, src: "ACESS" },
  ],
};

export const COMPETITION = [
  { group: "US AI-native insurance", offer: "Agents for US brokers, carriers and health plans", examples: "Harper (YC W25), US$46.8M seed + A · Alaffia, US$55M Series B", map: false, build: true, run: true, latam: false },
  { group: "Latin American insurtech", offer: "One process sold as a tool: claims or payments", examples: "LISA (Chile; insurers in Mexico and Argentina) · Osigu, US$10M Series B", map: false, build: true, run: true, latam: true },
  { group: "Strategy consultancies", offer: "A diagnosis and a programme; someone else builds it", examples: "Global firms", map: true, build: false, run: false, latam: true },
  { group: "AI interview tools", offer: "Voice interviews with employees", examples: "e.g. Sona8 (YC)", map: true, build: false, run: false, latam: false },
  { group: COMPANY, offer: "Maps top-down, builds with their IT team and runs the agents, across the chain and every line, with access inside Latin American insurers", examples: "", map: true, build: true, run: true, latam: true },
];

export const PRICING = {
  map: { low: 16000, high: 24000, base: 8000, perInterview: 200, note: "US$8K + US$200 per interview; credited if they sign within 90 days" },
  buildBroker: { low: 26000, high: 60000 },
  buildInsurer: { low: 40000, high: 150000 },
  runBroker: { low: 3000, high: 10000 },
  runInsurerPerMember: { low: 0.05, high: 0.15 },
  insurerMembers: 100000,
  insurerMonthsLive: 7,
  models: [
    { name: "Upfront + recurring", note: "our default" },
    { name: "Spread build", note: "no build fee up front" },
    { name: "Agentic-as-a-service", note: "paid per file or task" },
    { name: "Success-based", note: "a share of measured savings, capped at 25%" },
  ],
  runCostPerMonth: { hosting: 500, support: 1400 },
};

export const PATHS = [
  { path: "Follow the chain to insurers", payer: "Insurers", how: "Map, then per member or policy", worth: "US$60K–180K per 100K members", isDefault: true },
  { path: "Sell to other brokers", payer: "Brokers", how: "Build, then a monthly fee", worth: "US$36K–120K plus US$26K–60K build", isDefault: false },
  { path: "Healthcare providers", payer: "Clinics, hospitals", how: "Share of money recovered", worth: "Sized after the map", isDefault: false },
  { path: "Run the operation", payer: "Whoever hands it over", how: "Per member or per policy", worth: "Largest per customer, sized after the map", isDefault: false },
];
export const GATE = "Gate at month 6: a workflow live and a recurring contract signed.";

export const MILESTONES = {
  rows: [
    { k: "Voice interviews run", m3: 40, m6: 60, m12: 160 },
    { k: "Processes mapped", m3: 25, m6: 35, m12: 80 },
    { k: "Agent workflows live", m3: 0, m6: 1, m12: 4 },
    { k: "Paying brokers and insurers (target)", m3: 1, m6: 2, m12: 3 },
    { k: "On recurring contracts", m3: 0, m6: 1, m12: 2 },
  ],
  mrr: { m3: "—", m6: "US$0–3K", m12: "US$5K–12K" },
  mrrNumbers: { m6: [0, 3000], m12: [5000, 12000] },
  alsoReported: "Cost per interview (US$175–310 fully loaded), engineer-hours per process at company 2 against company 1 (target: half), share of agent work approved without edits, savings per US$1M of admin cost.",
};

export const FUNDS = {
  phases: [
    { months: "1–3", from: 1, to: 3, burn: "US$18K–19K", burnMid: 18500, spent: "~US$81K", spentMid: 81000, buys: "Voice agent and company brain built; the brokerage mapped" },
    { months: "4–6", from: 4, to: 6, burn: "US$23K–31K", burnMid: 27000, spent: "US$160K–175K", spentMid: 167500, buys: "First workflow live; first recurring contract" },
    { months: "7–12", from: 7, to: 12, burn: "US$31K–36K", burnMid: 35000, spent: "US$370K–385K", spentMid: 377500, buys: "One of the brokerage's insurers mapped; four workflows live" },
    { months: "13–20", from: 13, to: 20, burn: "~US$36K", burnMid: 36000, spent: "US$660K–675K", spentMid: 667500, buys: "Time to raise the seed with no revenue" },
  ],
  note: "Estimates for a Latin America-based team, founders unpaid until the seed. Any revenue extends the runway.",
};

export const ASK = {
  low: 400000,
  high: 700000,
  capLow: 5e6,
  capHigh: 8e6,
  instrument: "post-money SAFE",
  lowText: "US$400K reaches the seed milestone in 12 months: four agent workflows live and three paying brokers and insurers, two of them recurring.",
  highText: "Up to US$700K gives 20 months of runway at zero revenue.",
};

export const TEAM = [
  { name: "Tomás Borja Madero", role: "Co-founder · [role]", bio: "Co-runs an AI implementation firm. IE BBA; president of the IE AI and Investment Clubs." },
  { name: "Juan Pablo Barrios Gómez", role: "Co-founder · [role]", bio: "Co-runs an AI implementation firm. IE BBA." },
  { name: "Yash Semlani", role: "CTO", bio: "Lead engineer on a document-AI build for a logistics client. Harvard.", highlight: true },
  { name: "Agustín Borja", role: "Co-founder · [role]", bio: "Economics, Madrid; finance master's, New York. His family runs our pilot brokerage (no relation to Tomás)." },
  { name: "Pedro Fernandez", role: "Co-founder · [role]", bio: "President, IE NYC AI & Analytics Club. Founder, Santander X Explorer finalist. IE Economics; MSc Business Analytics & AI." },
];
export const FIRST_HIRE = "First hire: a claims-operations lead in Quito.";

export const SOURCES = [
  { figure: "Latin American premiums", value: "US$215.1B, 2024", basis: "MAPFRE Economics, via La Estrella de Panamá, Nov 2025" },
  { figure: "Ecuador premiums; claims paid", value: "US$2.23B; US$916M, 2024", basis: "Expreso, Feb 2025, citing Fedeseg" },
  { figure: "Private health members", value: "61.6M", basis: "Brazil 53.2M (ANS) · Argentina 6.8M (SSS) · Ecuador 1.7M (ACESS), 2026" },
  { figure: "Bills objected to by IESS", value: "Up to 90%", basis: "Primicias, 20 Jun 2026" },
  { figure: "Pilot brokerage", value: "#10–13; 2–3 h per comparison", basis: "Superintendencia de Compañías ranking; our scoping, 2026" },
  { figure: "Competitor rounds; cap range", value: "As shown; US$5M–8M", basis: "Company announcements; cap under the US$10M Carta 2025 median for US$250K–1M SAFEs" },
  { figure: "Operating cost of insurers", value: "5–10% of premiums", basis: "Estimate; to be checked against filings" },
  { figure: "Savings on admin cost", value: "12–34%", basis: "Hypothesis: in scope × agents can run × realized; measured per map" },
  { figure: "Price per member, health", value: "US$0.05–0.15 a month", basis: "Estimate, per module; never above 25% of measured savings" },
  { figure: "Savings example", value: "US$120K–340K a year per US$1M of admin cost", basis: "Our fee tops out at US$30K–85K; a hypothesis, measured per customer" },
  { figure: "Voice interviews", value: "US$0.11–0.15 a minute", basis: "ElevenLabs ~US$0.08 (vendor blogs) + language model + telephony" },
  { figure: "Prices, build and map cost", value: "As in the pricing and how-it-works sections", basis: "Our price list and cost model; run cost ~US$500 hosting + ~US$1.4K support a month" },
];

// ---------------------------------------------------------------------------------------------
// Added for investor diligence. These are our own assessments, not sourced facts: labelled as such in the UI.
// ---------------------------------------------------------------------------------------------

export type Evidence = "In the deck" | "Hypothesis" | "Gap to close";

export const QA: { q: string; a: string; evidence: Evidence; next: string }[] = [
  {
    q: "Why would an insurer let you inside its operations?",
    a: "Insurers in the region do not open their operations to outsiders. Our way in is a family relationship: Agustín's family runs a top-15 Ecuadorian brokerage that sells every line. First call held; mapping its processes.",
    evidence: "In the deck",
    next: "Convert the relationship into paper: signed pilot or letter of intent, data access, a named sponsor at the brokerage.",
  },
  {
    q: "How do you know agents can save 12–34% of admin cost?",
    a: "We do not claim to know yet. It is a hypothesis built as share in scope × share agents can run × share realized. The company map measures it per customer before anything is built, and our fee is capped at 25% of measured savings, so the customer never pays more than it saves.",
    evidence: "Hypothesis",
    next: "Report measured savings per US$1M of admin cost from the first brokerage map.",
  },
  {
    q: "Is this a services business or a software business?",
    a: "Today the map and the first builds are services-heavy. The model pushes toward software margin: each map feeds a process library, a repeat brokerage map costs ~US$8.5K against ~US$12K for the first, later workflows target half the engineer-hours, and the run phase carries ~US$1.9K a month of cost against US$3K–10K of price.",
    evidence: "In the deck",
    next: "Track engineer-hours per process at company 2 versus company 1 (target: half).",
  },
  {
    q: "What stops a well-funded US player from doing this in Latin America?",
    a: "US AI-native insurance companies (Harper, Alaffia) have raised tens of millions, but they sell to US brokers, carriers and health plans. In Latin America the barrier is access, not technology; we have a relationship inside an Ecuadorian brokerage. The process library built across regional companies is the second layer of defense.",
    evidence: "Hypothesis",
    next: "Show a second regional company mapped faster than the first.",
  },
  {
    q: "What happens when an agent gets a claim wrong?",
    a: "A person signs off anything that moves money. Pricing is outcome-linked on the success-based option, and the interview-to-map step gives us the rules the agent has to follow in each company.",
    evidence: "In the deck",
    next: "Report the share of agent work approved without edits, and the error rate on signed-off files.",
  },
  {
    q: "How concentrated is the plan on one brokerage?",
    a: "Fully, at the start. Milestones target three paying brokers and insurers by month 12, and the gate at month 6 (a workflow live and a recurring contract signed) decides whether we open the other paths.",
    evidence: "Gap to close",
    next: "Name the second and third target customers, and the Argentine health insurer conversation, with dates.",
  },
  {
    q: "What does it cost you to acquire a customer?",
    a: "Early customers come through relationships and founder time, so cash CAC is close to zero today; founders are unpaid until the seed. That will not scale, so the dashboard carries a CAC input in the unit-economics tab to test the model once paid acquisition starts.",
    evidence: "Hypothesis",
    next: "Track founder hours per signed customer as the real CAC proxy.",
  },
  {
    q: "What are the data-privacy and regulatory exposures?",
    a: "Claims and health files contain personal data. Ecuador has a personal data protection law (LOPDP) whose sanctions regime has applied since May 2023, and health data is normally treated as sensitive. The company brain runs on our own cloud and the workflows run inside each customer's own systems.",
    evidence: "Gap to close",
    next: "Confirm obligations with local counsel; define data residency and retention before the first data transfer.",
  },
  {
    q: "What do the unit economics look like at the first customer?",
    a: "A map sells for US$16K–24K against US$7K–17K of cost. The first broker workflow sells for US$26K–60K against US$26K–52K of cost, so the first build is roughly break-even; margin comes from the recurring run fee and from later, cheaper builds.",
    evidence: "In the deck",
    next: "Close the first map at the top of the price range and measure real cost against the model.",
  },
  {
    q: "Who is on the team and are they full-time?",
    a: "Four co-founders and a CTO, with AI implementation, engineering, finance and insurance-access backgrounds. Founders are unpaid until the seed. The first hire is a claims-operations lead in Quito.",
    evidence: "Gap to close",
    next: "State roles and time commitment per founder, and the entity and equity split.",
  },
  {
    q: "Why a post-money SAFE at a US$5M–8M cap?",
    a: "The cap sits under the US$10M Carta 2025 median for US$250K–1M SAFEs. US$400K at an US$8M cap sells 5%; US$700K at a US$5M cap sells 14%. The simulator on the Financials tab shows the effect on founders and investor returns.",
    evidence: "In the deck",
    next: "Decide the cap and any discount or MFN terms before the first investor call.",
  },
  {
    q: "What does the customer gain, in dollars?",
    a: "On US$1M of annual admin cost we estimate US$120K–340K of savings, so our fee tops out at US$30K–85K and the customer keeps the rest. The ROI calculator on the Economics tab lets a prospect plug in its own admin cost.",
    evidence: "Hypothesis",
    next: "Replace the estimate with measured savings from the first map.",
  },
];

export const RISKS: { risk: string; likelihood: 1 | 2 | 3; impact: 1 | 2 | 3; mitigation: string }[] = [
  { risk: "Access depends on one family relationship", likelihood: 2, impact: 3, mitigation: "Turn it into a signed pilot early; open a second door (Argentine health insurer) before month 6." },
  { risk: "Savings hypothesis (12–34%) does not hold", likelihood: 2, impact: 3, mitigation: "Measure per customer in the map; price on measured savings, capped at 25%." },
  { risk: "Agent errors on claims or payments", likelihood: 2, impact: 3, mitigation: "Human sign-off on anything that moves money; report share approved without edits." },
  { risk: "Integration with legacy insurer systems takes longer than planned", likelihood: 3, impact: 2, mitigation: "Build with the customer's IT team; start in the brokerage, where systems are lighter." },
  { risk: "Long insurer sales cycles delay recurring revenue", likelihood: 3, impact: 2, mitigation: "Brokerage first; gate at month 6; runway of 20 months at zero revenue with US$700K." },
  { risk: "Data-protection and health-data obligations", likelihood: 2, impact: 2, mitigation: "Local counsel review, data minimization, own-cloud company brain, retention policy." },
  { risk: "Vendor dependency (voice and language models)", likelihood: 2, impact: 2, mitigation: "Keep prompts, process library and evaluation sets portable across providers." },
  { risk: "Well-funded entrant moves into the region", likelihood: 2, impact: 2, mitigation: "Local access, process library, price discipline; speed to three paying customers." },
  { risk: "Part-time founders, unpaid until the seed", likelihood: 2, impact: 2, mitigation: "Hire the claims-operations lead in Quito; define roles and time commitment." },
];

export const DATA_ROOM: { item: string; have: boolean; note: string }[] = [
  { item: "Pre-seed deck with sources and assumptions", have: true, note: "17 slides, sourced ranges" },
  { item: "Pricing and cost model", have: true, note: "Map, build and run, with cost to us" },
  { item: "Market sizing chain", have: true, note: "Premiums × operating cost × savings × fee" },
  { item: "Use of funds and runway", have: true, note: "20 months at US$700K" },
  { item: "Signed pilot or letter of intent", have: false, note: "Placeholder on the access slide" },
  { item: "First map results (measured savings)", have: false, note: "Mapping started after first call" },
  { item: "Founder roles, time commitment and headshots", have: false, note: "[role] placeholders on the team slide" },
  { item: "Entity, cap table and SAFE terms", have: false, note: "Cap range only" },
  { item: "Data-protection and legal memo", have: false, note: "Needs local counsel" },
  { item: "Customer references or testimonials", have: false, note: "Pilot brokerage sponsor" },
];

export const WHY_NOW = [
  "AI agents can now interview, read documents and act inside business systems at a cost per interview of US$175–310 fully loaded.",
  "Insurers in Latin America are large (US$215.1B of premiums) and run on manual back-and-forth; claims and provider bills are objected to at high rates.",
  "US peers have raised tens of millions for the same idea in the US market; the Latin American market has tools for one process, not map, build and run.",
];
