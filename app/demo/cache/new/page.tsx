import { sharedCache } from "@/lib/shared-cache";
import { Probe, probeWork } from "@/app/demo/cache/probe";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const load = sharedCache(probeWork, ["probe-new-4"], { revalidate: 5 });
export default function Page() {
  return <Probe load={load} label="new" />;
}
