"use client";

import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type Mode = "hidden" | "prompt" | "ios";

/**
 * "Апп болгох" in the footer. On Android and desktop Chrome it opens the
 * browser's own install dialog; on iPhone Safari it shows the two taps that
 * add the site to the home screen. Hidden once the site runs as an app.
 */
export function InstallAppButton() {
  const [mode, setMode] = useState<Mode>("hidden");
  const [deferred, setDeferred] = useState<InstallPromptEvent | null>(null);
  const [showIosHelp, setShowIosHelp] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) return;

    const ua = navigator.userAgent;
    const isIos =
      /iPhone|iPad|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    let iosTimer: number | undefined;
    if (isIos) iosTimer = window.setTimeout(() => setMode("ios"), 0);

    function onPrompt(event: Event) {
      event.preventDefault();
      setDeferred(event as InstallPromptEvent);
      setMode("prompt");
    }
    function onInstalled() {
      setDeferred(null);
      setMode("hidden");
    }
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.clearTimeout(iosTimer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (mode === "hidden") return null;

  async function install() {
    if (mode === "ios") {
      setShowIosHelp((value) => !value);
      return;
    }
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice.catch(() => null);
    setDeferred(null);
    if (choice?.outcome === "accepted") setMode("hidden");
  }

  return (
    <div className="yume-install">
      <button type="button" onClick={install} className="yume-footer-social yume-install-btn">
        <Download size={15} aria-hidden="true" />
        Апп болгох
      </button>
      {showIosHelp ? (
        <div className="yume-install-help" role="dialog" aria-label="Нүүр дэлгэцэнд нэмэх">
          <button
            type="button"
            onClick={() => setShowIosHelp(false)}
            aria-label="Хаах"
            className="yume-install-close"
          >
            <X size={14} />
          </button>
          <p>
            Safari-н доод талын <Share size={14} aria-label="Хуваалцах" className="inline" />{" "}
            товчийг дараад <b>Add to Home Screen</b>-г сонгоорой.
          </p>
        </div>
      ) : null}
    </div>
  );
}
