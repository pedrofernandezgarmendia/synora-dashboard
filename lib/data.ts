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
