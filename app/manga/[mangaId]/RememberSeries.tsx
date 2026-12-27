"use client";

import { useEffect } from "react";
import { rememberSeries } from "@/lib/recent-series";

/** Notes this visit for the home page's "Саяхан үзсэн" row. */
export function RememberSeries({ id, title, coverUrl }: { id: string; title: string; coverUrl: string | null }) {
  useEffect(() => {
    rememberSeries({ id, title, coverUrl });
  }, [id, title, coverUrl]);

  return null;
}
