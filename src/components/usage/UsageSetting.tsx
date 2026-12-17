"use client";

import { useSyncExternalStore } from "react";
import { getConsent, onConsentChange, setConsent, type Consent } from "@/lib/usage";

const serverConsent = (): Consent => null;

/** Settings: see and change the usage-data choice at any time. */
export default function UsageSetting() {
  const consent = useSyncExternalStore<Consent>(onConsentChange, getConsent, serverConsent);
  const on = consent === "accepted";
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-[17px] text-ink-0">Share usage data</p>
        <p className="mt-1 text-[13px] text-ink-2">
          Screens, taps and scrolling, to improve the app. Never what you type.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label="Share usage data"
        onClick={() => setConsent(on ? "rejected" : "accepted")}
        className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${on ? "bg-gold-gradient" : "bg-[rgba(245,241,232,.15)]"}`}
      >
        <span
          className={`absolute top-1 h-6 w-6 rounded-full bg-[var(--ink-0)] transition-all ${on ? "left-7" : "left-1"}`}
        />
      </button>
    </div>
  );
}
