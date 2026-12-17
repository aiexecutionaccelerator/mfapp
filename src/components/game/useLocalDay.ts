"use client";

import { useSyncExternalStore } from "react";
import { todayLocal } from "@/lib/utils";

function subscribe(notify: () => void) {
  let timer: number;
  function check() {
    window.clearTimeout(timer);
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    timer = window.setTimeout(check, Math.max(1, midnight.getTime() - Date.now()));
    notify();
  }
  check();
  document.addEventListener("visibilitychange", check);
  window.addEventListener("pageshow", check);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", check);
    window.removeEventListener("pageshow", check);
  };
}

export function useLocalDay() {
  return useSyncExternalStore(subscribe, todayLocal, () => "");
}
