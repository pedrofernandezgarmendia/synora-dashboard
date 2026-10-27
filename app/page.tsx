import Dashboard from "@/components/Dashboard";
import { loadDataset } from "@/lib/data";

export const revalidate = 300; // refresh from Supabase at most every 5 minutes

export default async function Page() {
  const { claims, brokerages, source } = await loadDataset();
  return <Dashboard claims={claims} brokerages={brokerages} source={source} />;
}
