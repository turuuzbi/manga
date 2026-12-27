import { unstable_cache } from "next/cache";
import { Probe, probeWork } from "@/app/demo/cache/probe";
export const dynamic = "force-dynamic";
const load = unstable_cache(() => probeWork(), ["probe-old-2"], { revalidate: 5 });
export default function Page() { return <Probe load={load} />; }
