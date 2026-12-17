"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { getConsent, onConsentChange, setConsent, startUsage, type Consent } from "@/lib/usage";

const serverConsent = (): Consent | "unknown" => "unknown";

/**
 * Runs the usage recorder once he has accepted, and shows the notice until
 * he has chosen. Mounted once, in AppShell, so it covers every screen.
 */
export default function UsageTracker() {
  const consent = useSyncExternalStore<Consent | "unknown">(onConsentChange, getConsent, serverConsent);

  useEffect(() => {
    if (consent !== "accepted") return;
    return startUsage();
  }, [consent]);

  if (consent !== null) return null;
  return (
    <div
      role="dialog"
      aria-label="Usage data"
      className="print-hide fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+76px)] z-40 flex justify-center px-3"
    >
      <div className="w-full max-w-[406px] rounded-[16px] border border-[var(--line-strong)] bg-[var(--bg-1)] p-4 shadow-[0_12px_40px_rgba(0,0,0,.6)]">
        <p className="text-[14px] leading-snug text-ink-1">
          We record how the app is used (screens, taps and scrolling, never what you type) to make it better.{" "}
          <Link href="/privacy" className="text-gold-300 underline">
            Privacy
          </Link>
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setConsent("rejected")}
            className="press min-h-11 rounded-[12px] border border-[var(--line-strong)] text-[14px] font-semibold tracking-[0.06em] text-ink-0"
          >
            REJECT
          </button>
          <button
            type="button"
            onClick={() => setConsent("accepted")}
            className="press bg-gold-gradient min-h-11 rounded-[12px] text-[14px] font-semibold tracking-[0.06em] text-[#07090D]"
          >
            ACCEPT
          </button>
        </div>
      </div>
    </div>
  );
}
