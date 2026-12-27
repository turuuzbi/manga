import { headers } from "next/headers";
import { notFound } from "next/navigation";
import prisma from "@/lib/db";

/**
 * Preview only, never merged. Works for about 3 s, noting the longest gap
 * between 100 ms ticks (a paused function shows as a long gap), then opens a
 * database connection.
 */
export async function probeWork() {
  const start = Date.now();
  let last = start;
  let gap = 0;
  for (let i = 0; i < 30; i++) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const now = Date.now();
    gap = Math.max(gap, now - last);
    last = now;
  }
  const beforeDb = Date.now();
  await prisma.$queryRaw`SELECT 1 AS ok`;
  const end = Date.now();
  return `${start}_${end}_${gap}_${end - beforeDb}`;
}

export async function Probe({ load }: { load: () => Promise<string> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  await headers();
  await new Promise((resolve) => setTimeout(resolve, 50));
  return <p>refreshed:{await load()}:end</p>;
}
