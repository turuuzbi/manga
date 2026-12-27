import { headers } from "next/headers";
import { notFound } from "next/navigation";
import prisma from "@/lib/db";

/** Preview only, never merged: reads nothing, returns when it was last refreshed. */
export async function probeWork() {
  await prisma.$queryRaw`SELECT 1 AS ok FROM pg_sleep(0.6)`;
  return Date.now();
}

export async function Probe({ load }: { load: () => Promise<number> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  await headers();
  await new Promise((resolve) => setTimeout(resolve, 50));
  return <p>refreshed:{await load()}:end</p>;
}
