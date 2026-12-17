"use client";

import { Bell, Check } from "lucide-react";
import { useEffect, useState } from "react";
import SaveAsApp from "@/components/SaveAsApp";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { track } from "@/lib/analytics";
import { store } from "@/lib/data/store";
import { isDemo } from "@/lib/env";
import { getReminderSupport, hasActiveSubscription, subscribeToPush } from "@/lib/push";

/**
 * Asked on the success screen of his first completed Mission, when he has
 * just felt what finishing one is like (17 Dec). One tap turns on the daily
 * reminder.
 *
 * It goes by whether THIS PHONE is registered for notifications, not by the
 * profile's `notifications_enabled`: that flag defaults to true, but a phone
 * only receives reminders once it has subscribed, and until now the only
 * way to subscribe was to switch the setting off and on again in Settings.
 * So nearly nobody was getting reminders.
 */
type State = "checking" | "ask" | "saving" | "on" | "install" | "blocked" | "none";

export default function ReminderPrompt() {
  const { showToast } = useToast();
  const [state, setState] = useState<State>("checking");

  useEffect(() => {
    let live = true;
    void (async () => {
      const support = isDemo() ? "supported" : getReminderSupport();
      const next: State =
        support === "unsupported"
          ? "none"
          : support === "ios-needs-install"
            ? "install"
            : !isDemo() && (await hasActiveSubscription().catch(() => false))
              ? "none"
              : "ask";
      if (live) setState(next);
    })();
    return () => {
      live = false;
    };
  }, []);

  async function turnOn() {
    setState("saving");
    try {
      // The browser's own permission question is the ask; no extra screen.
      const result = isDemo() ? "granted" : await subscribeToPush();
      track("reminder_prompt_answered", { result });
      if (result === "error") throw new Error("subscribe failed");
      await store.updateProfile({ notifications_enabled: true });
      setState(result === "granted" ? "on" : "blocked");
    } catch {
      setState("ask");
      showToast("Couldn't turn reminders on. Please try again.");
    }
  }

  if (state === "checking" || state === "none") return null;
  if (state === "on") {
    return (
      <p role="status" className="mt-8 flex items-center justify-center gap-2 text-[15px] text-ink-1">
        <Check aria-hidden size={16} className="text-gold-300" /> Daily reminder is on.
      </p>
    );
  }

  return (
    <div className="glass mt-8 rounded-[16px] p-4 text-left">
      <p className="flex items-center gap-2 text-[17px] text-ink-0">
        <Bell aria-hidden size={18} className="text-gold-300" />
        Want a daily reminder?
      </p>
      {state === "install" ? (
        <>
          <p className="mt-2 text-[15px] leading-snug text-ink-1">
            On iPhone, save the app to your home screen first. Then open it from there and turn on Daily Mission
            Reminder in Settings.
          </p>
          <div className="mt-3 text-[14px] font-semibold tracking-[0.08em] text-gold-300">
            <SaveAsApp className="inline-flex min-h-11 items-center uppercase" />
          </div>
        </>
      ) : state === "blocked" ? (
        <p className="mt-2 text-[15px] leading-snug text-ink-1">
          Notifications are blocked for this site. Allow them in your browser settings, then turn on Daily Mission
          Reminder in Settings.
        </p>
      ) : (
        <>
          <p className="mt-2 text-[15px] leading-snug text-ink-1">
            One nudge a day for your next Mission. You can turn it off in Settings.
          </p>
          <div className="mt-3">
            <Button variant="secondary" loading={state === "saving"} onClick={() => void turnOn()}>
              REMIND ME DAILY
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
