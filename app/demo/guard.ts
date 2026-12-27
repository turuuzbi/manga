import { notFound } from "next/navigation";

/** Test pages for the signed-in screens. Never in production, never merged. */
export function previewOnly() {
  if (process.env.VERCEL_ENV === "production") notFound();
}
