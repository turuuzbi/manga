import { unstable_cache } from "next/cache";
import { Probe, probeWork } from "@/app/demo/cache/probe";
export const dynamic = "force-dynamic";
const load = unstable_cache(probeWork, ["probe-old-3"], { revalidate: 5 });
export default function Page(props: { searchParams: Promise<{ d?: string }> }) {
  return <Probe load={load} searchParams={props.searchParams} />;
}
