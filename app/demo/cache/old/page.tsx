import { unstable_cache } from "next/cache";
import { Probe, probeWork } from "@/app/demo/cache/probe";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const load = unstable_cache(probeWork, ["probe-old-4"], { revalidate: 5 });
export default function Page() {
  return <Probe load={load} label="old" />;
}
