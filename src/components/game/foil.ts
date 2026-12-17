"use client";

import { useSyncExternalStore } from "react";

// A finish is cosmetic. Replay never creates or modifies a mission record.
const prefix = "mf.foil.";
const earned = new Set<string>();
const changed = "mf:foil";
function subscribe(notify: () => void) {
  window.addEventListener(changed, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(changed, notify);
    window.removeEventListener("storage", notify);
  };
}

function hasFoil(id?: string) {
  if (!id) return false;
  if (earned.has(id)) return true;
  try { return localStorage.getItem(prefix + id) === "1"; }
  catch { return false; }
}

export function useFoil(recordId?: string) {
  return useSyncExternalStore(subscribe, () => hasFoil(recordId), () => false);
}

export function awardFoil(id: string) {
  earned.add(id);
  try { localStorage.setItem(prefix + id, "1"); }
  catch { /* Private browsing can restrict storage. Keep it for this visit. */ }
  window.dispatchEvent(new Event(changed));
}
