"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import Headline from "@/components/ui/Headline";
import { useToast } from "@/components/ui/Toast";
import { track } from "@/lib/analytics";
import { store, useAppData } from "@/lib/data/store";

const NAME_KEY = "mission.onboardingName";

/**
 * One screen (17 Dec 2026): his name, the card loop, and
 * "Do you have your set?", which takes him straight into a Mission he can do
 * now, with or without his set.
 *
 * It used to be a setup screen (name and identity sentence) and three How It
 * Works screens before any Mission; 52 of 62 signups never completed one.
 * The identity sentence is written in Mission 13 and editable in Settings;
 * the full How It Works screens are still under Settings.
 */
export default function OnboardingPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { profile } = useAppData();

  const [name, setNameState] = useState("");
  const [pending, setPending] = useState<boolean | null>(null);
  const finishing = useRef(false);

  // A refresh must never lose what he typed.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNameState(window.sessionStorage.getItem(NAME_KEY) ?? "");
  }, []);

  // Already onboarded? This page must never show again, except while
  // finish() itself is redirecting.
  useEffect(() => {
    if (profile?.onboarding_completed && !finishing.current) router.replace("/missions");
  }, [profile, router]);

  useEffect(() => {
    track("onboarding_started");
  }, []);

  function setName(next: string) {
    window.sessionStorage.setItem(NAME_KEY, next);
    setNameState(next);
  }

  const ready = name.trim().length > 0;

  async function finish(hasSet: boolean) {
    if (!ready || finishing.current) return;
    finishing.current = true;
    setPending(hasSet);
    try {
      await store.updateProfile({
        display_name: name.trim(),
        onboarding_completed: true,
        ...(hasSet ? { set_status: "arrived" as const } : {}),
      });
      track("profile_setup_completed");
      track("set_status_selected", { setStatus: hasSet ? "arrived" : "none", via: "onboarding" });
      track("onboarding_completed");
      window.sessionStorage.removeItem(NAME_KEY);
      router.replace("/missions");
    } catch {
      finishing.current = false;
      setPending(null);
      showToast("Couldn't save that. Please try again.", { retry: () => void finish(hasSet) });
    }
  }

  return (
    <main className="flex flex-1 flex-col pt-8 pb-10">
      <Headline>WELCOME TO YOUR MISSION</Headline>

      <div className="mt-6">
        <Field label="Your name" value={name} onChange={setName} maxLength={60} autoComplete="name" />
      </div>

      <p className="mt-6 text-[17px] leading-relaxed text-ink-1">
        Choose a card. Do the mission in real life. Write one sentence about it
        to reveal the card you’ve earned.
      </p>

      <div className="mt-auto pt-10">
        <p className="mb-3 text-center text-[17px] text-ink-0">Do you have your set?</p>
        <div className="space-y-2">
          <Button loading={pending === true} disabled={!ready || pending !== null} onClick={() => void finish(true)}>
            YES, SHOW MY CARDS
          </Button>
          <Button
            variant="secondary"
            loading={pending === false}
            disabled={!ready || pending !== null}
            onClick={() => void finish(false)}
          >
            NOT YET, START WITHOUT IT
          </Button>
        </div>
        {!ready && <p className="mt-3 text-center text-[13px] text-ink-2">Enter your name to start.</p>}
      </div>
    </main>
  );
}
