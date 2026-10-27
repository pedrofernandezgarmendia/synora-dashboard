import Dashboard from "@/components/Dashboard";
import { loadDataset, summarize } from "@/lib/data";

export const revalidate = 300; // refresh from Supabase at most every 5 minutes

export default async function Page() {
  const { claims, brokerages, source } = await loadDataset();
  const summary = summarize(claims);
  return <Dashboard summary={summary} brokerageCount={brokerages.length} source={source} />;
}
