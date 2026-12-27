import { headers } from "next/headers";
import { notFound } from "next/navigation";
import prisma from "@/lib/db";

/**
 * Preview only, never merged. Works for about 25 s in 100 ms ticks and logs
 * every gap over 400 ms (a paused function shows as a long one), then opens a
 * database connection.
 */
export async function probeWork(label: string) {
  const start = Date.now();
  let last = start;
  const gaps: string[] = [];
  for (let i = 0; i < 250; i++) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const now = Date.now();
    if (now - last > 400) gaps.push(`${last - start}+${now - last}`);
    last = now;
  }
  let db = "ok";
  const beforeDb = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1 AS ok`;
  } catch (error) {
    db = error instanceof Error ? error.message.slice(-60) : "error";
  }
  const line = `PROBE ${label} start=${new Date(start).toISOString().slice(11, 23)} took=${beforeDb - start} gaps=[${gaps.join(" ")}] db=${db}/${Date.now() - beforeDb}`;
  console.log(line);
  return `${Date.now()}`;
}

export async function Probe({ load, label }: { load: (label: string) => Promise<string>; label: string }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  await headers();
  await new Promise((resolve) => setTimeout(resolve, 1500));
  return <p>refreshed:{await load(label)}:end</p>;
}
