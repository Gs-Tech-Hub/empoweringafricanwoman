import HomePage from "@/components/home/HomePage";
import { getCurrentRegion } from "@/lib/region/get-current-region";

export const dynamic = "force-dynamic";

export default async function Home() {
  const regionId = await getCurrentRegion();
  return <HomePage regionId={regionId} />;
}
