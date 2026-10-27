"use client";

import { useEffect, useState } from "react";
import type { Brokerage, Claim } from "@/lib/data";
import { COMPANY } from "@/lib/deck";
import PilotSim from "./PilotSim";
import { DiligenceTab, FinancialsTab, RoadmapTab, SourcesTab, StrategyTab } from "./tabs-b";
import { EconomicsTab, MarketTab, SummaryTab } from "./tabs-a";

const TABS = [
  { id: "summary", label: "Investor summary" },
  { id: "market", label: "Market" },
  { id: "economics", label: "Unit economics" },
  { id: "financials", label: "Financials & SAFE" },
  { id: "strategy", label: "Product & strategy" },
  { id: "roadmap", label: "Roadmap & team" },
  { id: "diligence", label: "Diligence" },
  { id: "pilot", label: "Pilot simulation" },
  { id: "sources", label: "Sources" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function Dashboard({
  claims,
  brokerages,
  source,
}: {
  claims: Claim[];
  brokerages: Brokerage[];
  source: "supabase" | "sample";
}) {
  const [tab, setTab] = useState<TabId>("summary");

  // Keep the tab in the URL hash so a link opens the right view.
  useEffect(() => {
    const read = () => {
      const h = window.location.hash.replace("#", "") as TabId;
      if (TABS.some((t) => t.id === h)) setTab(h);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const go = (id: string) => {
    setTab(id as TabId);
    try {
      window.history.replaceState(null, "", `#${id}`);
    } catch {
      /* ignore */
    }
    window.scrollTo({ top: 0 });
  };

  return (
    <main className="page">
      <header className="header">
        <div>
          <h1>{COMPANY}</h1>
          <p className="sub">AI Workforce for Insurance · investor dashboard · pre-seed 2026</p>
        </div>
        <span className={`badge ${source}`}>{source === "supabase" ? "Live: Supabase" : "Sample data (synthetic)"}</span>
      </header>

      <nav className="tabs" role="tablist" aria-label="Dashboard sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`tab ${tab === t.id ? "active" : ""}`} onClick={() => go(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>

      <div className="tab-body">
        {tab === "summary" && <SummaryTab goto={go} />}
        {tab === "market" && <MarketTab />}
        {tab === "economics" && <EconomicsTab />}
        {tab === "financials" && <FinancialsTab />}
        {tab === "strategy" && <StrategyTab />}
        {tab === "roadmap" && <RoadmapTab />}
        {tab === "diligence" && <DiligenceTab />}
        {tab === "pilot" && <PilotSim claims={claims} brokerages={brokerages} source={source} />}
        {tab === "sources" && <SourcesTab />}
      </div>

      <footer className="footer">
        Illustrative, pre-seed 2026. {COMPANY} is a placeholder name. Figures are ranges and estimates unless a source is shown. The pilot simulation uses synthetic data and is not a result.
      </footer>
    </main>
  );
}
