"use client";

import { useSyncExternalStore } from "react";

// Older accounts have already saved their name and set, but haven't seen
// the cards. Show the new introduction once per account on this device.
const viewed = new Set<string>();
const key = (id: string) => "mf.cardTutorial.v1." + id;

export function rememberTutorial(id: string) {
  viewed.add(id);
  try { localStorage.setItem(key(id), "1"); }
  catch { /* Keep the in-memory flag if storage is disabled. */ }
}

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  return () => window.removeEventListener("storage", notify);
}

export function useNeedsTutorial(id?: string) {
  return useSyncExternalStore(subscribe, () => {
    if (!id || viewed.has(id)) return false;
    try { return localStorage.getItem(key(id)) !== "1"; }
    catch { return false; }
  }, () => false);
}
