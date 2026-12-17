"use client";

import { useEffect, useSyncExternalStore } from "react";
import { getConsent, onConsentChange, startUsage, type Consent } from "@/lib/usage";

const serverConsent = (): Consent => null;

// Settings is the only place to opt in. Keep existing choices across visits.
export default function UsageTracker() {
  const consent = useSyncExternalStore<Consent>(onConsentChange, getConsent, serverConsent);

  useEffect(() => {
    if (consent !== "accepted") return;
    return startUsage();
  }, [consent]);

  return null;
}
