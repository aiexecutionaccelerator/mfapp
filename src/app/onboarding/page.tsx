"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import CollectibleCard from "@/components/game/CollectibleCard";
import Wordmark from "@/components/Wordmark";
import { dealHand } from "@/content/cards";
import styles from "./onboarding.module.css";

import Headline from "@/components/ui/Headline";
import { useToast } from "@/components/ui/Toast";
import { track } from "@/lib/analytics";
import { store, useAppData } from "@/lib/data/store";

const openingHand = dealHand(new Set(), false, new Set());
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
        set_status: hasSet ? "arrived" : profile?.set_status === "ordered" ? "ordered" : "none",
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
    <main className={styles.welcome}>
      <Wordmark className="justify-center" />
      <div aria-hidden className={styles.deal}>
        {openingHand.map(card => (
          <div key={card.number}><CollectibleCard card={card} small /></div>
        ))}
      </div>
      <Headline>Welcome</Headline>
      <p className="mt-2 text-[16px] leading-snug text-ink-1">
        Choose a mission, do it in real life, and collect your card.
      </p>
      <label className="mt-5 block text-left text-sm text-ink-1">
        Your name
        <input className={styles.name} value={name} onChange={e => setName(e.target.value)}
          autoComplete="given-name" maxLength={60} placeholder="First name" />
      </label>
      <p className="mt-5 mb-3 text-[16px]">Do you have your fragrance set?</p>
      <div className="grid gap-2">
        <Button loading={pending === true} disabled={!ready || pending !== null} onClick={() => void finish(true)}>
          Yes, show me the missions
        </Button>
        <Button variant="secondary" loading={pending === false}
          disabled={!ready || pending !== null} onClick={() => void finish(false)}>
          Start without a set
        </Button>
      </div>
    </main>
  );
}
