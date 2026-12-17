"use client";

import { ArrowRight, ChevronLeft, Flame, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Wordmark from "@/components/Wordmark";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import CardStrike from "@/components/game/CardStrike";
import ChoiceContent from "@/components/game/ChoiceContent";
import CollectibleCard from "@/components/game/CollectibleCard";
import { rememberTutorial } from "@/components/onboarding/cardTutorial";
import { openingHand, type Card } from "@/content/cards";
import { TRIGGERS } from "@/content/triggers";
import { track } from "@/lib/analytics";
import { store, useAppData } from "@/lib/data/store";
import hand from "@/components/game/hand.module.css";
import styles from "./onboarding.module.css";

const NAME_KEY = "mission.onboardingName";

type Screen = { step: "pick" | "setup" } | { step: "action" | "reward"; card: Card };
const steps = { pick: 1, action: 2, reward: 3 };

export default function OnboardingPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { profile, error, refresh } = useAppData();
  const [screen, setScreen] = useState<Screen>({ step: "pick" });
  const [name, setNameState] = useState("");
  const [pending, setPending] = useState<boolean | null>(null);
  const finishing = useRef(false);
  const content = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!profile || profile.onboarding_completed || started.current) return;
    started.current = true;
    track("onboarding_started");
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNameState(window.sessionStorage.getItem(NAME_KEY) ?? profile.display_name ?? "");
    } catch { /* Session storage is optional. */ }
  }, [profile]);

  useEffect(() => {
    window.scrollTo(0, 0);
    content.current?.focus({ preventScroll: true });
  }, [screen]);

  function setName(next: string) {
    setNameState(next);
    try { window.sessionStorage.setItem(NAME_KEY, next); } catch { /* Keep the name in this form. */ }
  }

  function goToMissions() {
    if (!profile || finishing.current) return;
    rememberTutorial(profile.id);
    router.replace("/missions");
  }

  function skip() {
    if (profile?.onboarding_completed) goToMissions();
    else setScreen({ step: "setup" });
  }

  async function finish(hasSet: boolean) {
    if (!name.trim() || !profile || profile.onboarding_completed || finishing.current) return;
    finishing.current = true;
    setPending(hasSet);
    const setStatus = hasSet ? "arrived" : profile.set_status === "ordered" ? "ordered" : "none";
    try {
      await store.updateProfile({
        display_name: name.trim(),
        onboarding_completed: true,
        set_status: setStatus,
      });
    } catch {
      finishing.current = false;
      setPending(null);
      showToast("Couldn’t save that. Please try again.", { retry: () => void finish(hasSet) });
      return;
    }
    rememberTutorial(profile.id);
    track("profile_setup_completed");
    track("set_status_selected", { setStatus, via: "onboarding" });
    track("onboarding_completed");
    try { window.sessionStorage.removeItem(NAME_KEY); } catch { /* The profile is already saved. */ }
    router.replace(screen.step === "reward" ? `/missions/${screen.card.number}` : "/missions");
  }

  if (!profile) return (
    <main className="grid flex-1 place-items-center">
      {error ? <Button onClick={refresh}>Try again</Button> : <Spinner />}
    </main>
  );

  const { step } = screen;
  const replay = profile.onboarding_completed && pending === null;
  const ready = name.trim().length > 0 && pending === null;
  const setup = (
    <div className={styles.setup}>
      <label className="block text-left text-sm text-ink-1">
        Your name
        <input className={styles.name} value={name} onChange={e => setName(e.target.value)}
          autoComplete="given-name" maxLength={60} placeholder="First name" disabled={pending !== null} />
      </label>
      <p className="mt-4 mb-2 text-[16px]">Do you have your fragrance set?</p>
      <div className="grid gap-2">
        <Button loading={pending === true} disabled={!ready} onClick={() => void finish(true)}>
          {step === "reward" ? "Yes, start my mission" : "Yes, show me the missions"}
        </Button>
        <Button variant="secondary" loading={pending === false}
          disabled={!ready} onClick={() => void finish(false)}>
          Start without a set
        </Button>
      </div>
    </div>
  );

  return (
    <main className={styles.welcome}>
      <header className={styles.nav}>
        {step === "pick" ? <Wordmark /> : (
          <button type="button" disabled={pending !== null} onClick={() => setScreen(
            screen.step === "reward" ? { step: "action", card: screen.card } : { step: "pick" }
          )}>
            <ChevronLeft size={18} />Back
          </button>
        )}
        {step === "pick" || step === "action"
          ? <button type="button" onClick={skip}>Skip tutorial</button>
          : <Wordmark />}
      </header>
      <div className={styles.content} data-step={step} ref={content} tabIndex={-1} key={step}>
        {step !== "setup" && (
          <>
            <div aria-hidden className={styles.progress}>
              {[1, 2, 3].map(n => <span key={n} data-active={n <= steps[step]} />)}
            </div>
            <p className={styles.kicker}>How to play · {steps[step]} of 3</p>
          </>
        )}

        {step === "pick" && <>
          <h1 className={styles.heading}>Pick a mission</h1>
          <p className={styles.intro}>Choose one thing you can do today. Tap a card to try it.</p>
          <div className={hand.choices}>
            {openingHand.map(card => (
              <button type="button" key={card.number} className={hand.choice}
                data-tone={card.mission.recommendedTrigger} onClick={() => setScreen({ step: "action", card })}>
                <ChoiceContent card={card} />
              </button>
            ))}
          </div>
        </>}

        {screen.step === "action" && <>
          <h1 className={styles.heading}>Do it in real life</h1>
          <div className={styles.example}>
            <CollectibleCard card={screen.card} />
          </div>
          <p className={styles.value}>{TRIGGERS[screen.card.mission.recommendedTrigger].provedWith}</p>
          <h2 className={styles.task}>{screen.card.task.label}</h2>
          <p className={styles.intro}>{screen.card.task.instruction}</p>
          <p className={styles.how}>When you finish, tap <strong>“I did it”</strong> to transform the card.</p>
          <Button onClick={() => setScreen({ step: "reward", card: screen.card })}>
            <Sparkles size={18} aria-hidden /> Preview the reward
          </Button>
        </>}

        {screen.step === "reward" && <>
          <h1 className={styles.heading}>Collect your card</h1>
          <CardStrike card={screen.card} preview>
            <div aria-live="polite">
              <p className={styles.intro}>Finish the mission to add <strong>{screen.card.title}</strong> to your collection.</p>
              <p className={styles.streak}><Flame size={17} fill="currentColor" aria-hidden />One mission a day builds your streak.</p>
            </div>
            {replay ? (
              <Button className="mt-6" onClick={goToMissions}>See today’s missions <ArrowRight size={18} /></Button>
            ) : setup}
          </CardStrike>
        </>}

        {step === "setup" && <>
          <div aria-hidden className={styles.deal}>
            {openingHand.map(card => (
              <div key={card.number}><CollectibleCard card={card} small /></div>
            ))}
          </div>
          <h1 className={styles.heading}>Welcome</h1>
          <p className={styles.intro}>Complete one mission a day to collect cards and build a streak.</p>
          {setup}
        </>}
      </div>
    </main>
  );
}
