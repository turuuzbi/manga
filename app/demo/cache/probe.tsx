import { headers } from "next/headers";
import { notFound } from "next/navigation";
import prisma from "@/lib/db";

/**
 * Preview only, never merged. Works for about 3 s, noting the longest gap
 * between 100 ms ticks (a paused function shows as a long gap), then opens a
 * database connection.
 */
export async function probeWork(_delay: number) {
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

export async function Probe({
  load,
  searchParams,
}: {
  load: (delay: number) => Promise<string>;
  searchParams: Promise<{ d?: string }>;
}) {
  if (process.env.VERCEL_ENV === "production") notFound();
  await headers();
  const delay = (await searchParams).d === "late" ? 1500 : 50;
  await new Promise((resolve) => setTimeout(resolve, delay));
  return <p>refreshed:{await load(delay)}:end</p>;
}
