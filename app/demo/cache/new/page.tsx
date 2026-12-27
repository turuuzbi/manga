import { sharedCache } from "@/lib/shared-cache";
import { Probe, probeWork } from "@/app/demo/cache/probe";
export const dynamic = "force-dynamic";
const load = sharedCache(probeWork, ["probe-new-3"], { revalidate: 5 });
export default function Page(props: { searchParams: Promise<{ d?: string }> }) {
  return <Probe load={load} searchParams={props.searchParams} />;
}
