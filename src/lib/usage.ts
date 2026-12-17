/**
 * Usage recording (17 Dec 2026): what Yuri asked for to see where people
 * stop. Every 10 seconds, while the app is on screen, it notes which screen
 * and section he is on, how far he scrolled, what he tapped and, with a
 * mouse, where the cursor went. Three samples go up together every 30
 * seconds as one `usage` event in analytics_events (that table allows 300
 * events an hour and 2 KB each, so samples are batched and compact).
 *
 * Never recorded: anything he types, or the text of long buttons (his own
 * code lines are buttons). Only runs after he accepts the notice
 * (ConsentBanner); rejecting stops it, and Settings can change the choice.
 */
import { track } from "@/lib/analytics";

const KEY = "mf.usage.consent";
export type Consent = "accepted" | "rejected" | null;

export function getConsent(): Consent {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === "accepted" || v === "rejected" ? v : null;
  } catch {
    return null;
  }
}

const listeners = new Set<() => void>();
export function setConsent(value: Exclude<Consent, null>): void {
  try {
    window.localStorage.setItem(KEY, value);
  } catch {
    /* private mode: the choice lasts for this visit only */
  }
  listeners.forEach((fn) => fn());
}
export function onConsentChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const SAMPLE_MS = 10_000;
const BATCH = 3;

/** One 10-second sample. Short keys: the whole batch must fit in 2 KB. */
export interface Sample {
  /** Screen, e.g. /missions/2 */
  p: string;
  /** Section in the middle of the screen, e.g. "R: Record" */
  s: string;
  /** Seconds of these 10 he was active (touched, scrolled, typed or moved). */
  a: number;
  /** Scroll position now and furthest reached, as % of the page. */
  y: number;
  ym: number;
  /** Pixels scrolled, and how many times he changed direction. */
  sd: number;
  sr: number;
  /** Taps or clicks, and keys pressed (a count, never the keys). */
  t: number;
  k: number;
  /** What he tapped: up to four short labels. */
  c: string[];
  /** Field he was typing in, by its label. */
  f: string;
  /** Mouse only: cursor travel in px, and up to five positions (x%, y%). */
  md: number;
  mp: number[][];
}

const blank = (): Sample => ({ p: "", s: "", a: 0, y: 0, ym: 0, sd: 0, sr: 0, t: 0, k: 0, c: [], f: "", md: 0, mp: [] });

function labelOf(target: EventTarget | null): string {
  const el = (target as Element | null)?.closest?.("button, a, [role=radio], [role=tab], input[type=checkbox], summary");
  if (!el) return "";
  const text = (el.getAttribute("aria-label") ?? el.textContent ?? "").replace(/\s+/g, " ").trim();
  // Long button text is his own words (code lines): note the tap, not the text.
  return text.length > 40 ? el.tagName.toLowerCase() : text;
}

function sectionNow(): string {
  const el = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
  const section = el?.closest("section[aria-label], section[id], [data-section]");
  return (section?.getAttribute("aria-label") ?? section?.getAttribute("data-section") ?? section?.id ?? "").slice(0, 40);
}

const scrollPct = () => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max <= 0 ? 0 : Math.round((window.scrollY / max) * 100);
};

/** Starts recording; returns the function that stops it. */
export function startUsage(): () => void {
  let cur = blank();
  let batch: Sample[] = [];
  let activeSeconds = new Set<number>();
  let lastY = window.scrollY;
  let lastDir = 0;
  let lastMouse: [number, number] | null = null;
  let lastPoint = 0;

  const active = () => activeSeconds.add(Math.floor(Date.now() / 1000));
  const onScroll = () => {
    const y = window.scrollY;
    const d = y - lastY;
    if (d !== 0) {
      cur.sd += Math.abs(d);
      const dir = Math.sign(d);
      if (lastDir && dir !== lastDir) cur.sr += 1;
      lastDir = dir;
      lastY = y;
      cur.ym = Math.max(cur.ym, scrollPct());
      active();
    }
  };
  const onClick = (e: Event) => {
    cur.t += 1;
    const label = labelOf(e.target);
    if (label && cur.c.length < 4) cur.c.push(label);
    active();
  };
  const onKey = () => {
    cur.k += 1;
    active();
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (lastMouse) cur.md += Math.round(Math.hypot(e.clientX - lastMouse[0], e.clientY - lastMouse[1]));
    lastMouse = [e.clientX, e.clientY];
    const now = Date.now();
    if (now - lastPoint >= 2000 && cur.mp.length < 5) {
      lastPoint = now;
      cur.mp.push([Math.round((e.clientX / window.innerWidth) * 100), Math.round((e.clientY / window.innerHeight) * 100)]);
    }
    active();
  };

  const send = () => {
    if (!batch.length) return;
    track("usage", { v: 1, w: window.innerWidth, n: batch });
    try {
      window.sessionStorage.setItem("mf.usage.last", JSON.stringify(batch));
    } catch {
      /* fine */
    }
    batch = [];
  };
  const sample = () => {
    if (document.visibilityState !== "visible") return;
    const focused = document.activeElement;
    cur.p = window.location.pathname;
    cur.s = sectionNow();
    cur.a = Math.min(10, activeSeconds.size);
    cur.y = scrollPct();
    cur.ym = Math.max(cur.ym, cur.y);
    cur.f =
      focused && /^(TEXTAREA|INPUT)$/.test(focused.tagName)
        ? (focused.getAttribute("aria-label") ?? focused.getAttribute("name") ?? "field").slice(0, 40)
        : "";
    batch.push(cur);
    cur = blank();
    activeSeconds = new Set();
    if (batch.length >= BATCH) send();
  };
  const onHide = () => {
    if (document.visibilityState === "hidden") {
      sample();
      send();
    }
  };

  const timer = window.setInterval(sample, SAMPLE_MS);
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("click", onClick, true);
  document.addEventListener("keydown", onKey, true);
  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("visibilitychange", onHide);
  window.addEventListener("pagehide", send);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("click", onClick, true);
    document.removeEventListener("keydown", onKey, true);
    window.removeEventListener("pointermove", onMove);
    document.removeEventListener("visibilitychange", onHide);
    window.removeEventListener("pagehide", send);
    send();
  };
}
