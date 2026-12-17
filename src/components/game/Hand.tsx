"use client";

import { ChevronRight, CircleCheck, Flame } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Wordmark from "@/components/Wordmark";
import { CARDS } from "@/content/cards";
import { TRIGGERS } from "@/content/triggers";
import { useToast } from "@/components/ui/Toast";
import { track } from "@/lib/analytics";
import { store } from "@/lib/data/store";
import type { Mission } from "@/lib/data/types";
import { dealHand } from "@/lib/dailyHand";
import { computeGame } from "@/lib/game";
import { completedMissionNumbers } from "@/lib/stats";
import { useLocalDay } from "./useLocalDay";
import CollectibleCard from "./CollectibleCard";
import styles from "./hand.module.css";

export default function Hand({ missions, drafts, owns, showCourse }: {
  missions: Mission[];
  drafts: Set<number>;
  owns: boolean;
  showCourse: () => void;
}) {
  const today = useLocalDay();
  const hand = dealHand(missions, owns, drafts, today);
  const { streak, streakToday } = computeGame(missions);
  const done = completedMissionNumbers(missions);
  const allDone = hand.every(slot => slot.kind === "done");
  const earned = CARDS.filter(c => done.has(c.number)).length;
  const router = useRouter();
  const { showToast } = useToast();
  const needsSet = !owns && !done.has(1) && !missions.some(m => m.mission_number === 1 && m.removed_at);
  async function setArrived() {
    try {
      await store.updateProfile({ set_status: "arrived" });
      track("set_marked_arrived");
      router.push("/missions/1");
    } catch {
      showToast("Couldn’t update your set. Please try again.");
    }
  }

  return (
    <main className={styles.play}>
      <header className="flex items-center justify-between gap-2">
        <Wordmark />
        <Link href="/collection" className="flex min-h-11 items-center gap-1 text-sm text-gold-300">
          {earned} of {CARDS.length} cards <ChevronRight size={15} />
        </Link>
      </header>
      <h1 className={styles.heading}>{allDone ? "All three done" : streakToday ? "Today’s missions" : "Choose a mission"}</h1>
      <p className={styles.hint}>
        {streak > 0 && <span className={styles.streak}><Flame size={16} fill="currentColor" />{streak}-day streak</span>}
        {allDone ? "New tasks tomorrow." : streakToday ? "Daily goal complete."
          : streak ? "Do one to keep it going." : earned ? "Do one to start a streak." : "Do one today to earn your first card."}
      </p>
      <div className={styles.choices}>
        {hand.map(slot => {
          const { value, card, kind } = slot;
          const won = kind === "done";
          const daily = kind === "practice";
          const task = daily ? slot.task : card.task;
          const href = won ? `/log/${slot.record.id}` : daily ? `/missions/daily/${value}` : `/missions/${card.number}`;
          return (
            <Link key={value} className={styles.choice} data-tone={value} data-won={won} href={href}>
              <span aria-hidden className={styles.art}><CollectibleCard card={card} won={won || daily} small /></span>
              <span className={styles.copy}>
                <span className={styles.suit}>
                  {TRIGGERS[value].provedWith}
                  {kind === "mission" && slot.draft && " · Continue"}
                  {daily && " · Practice"}
                </span>
                <strong>{won ? "Done today" : kind === "removed" ? "Restore entry" : task.label}</strong>
                <span className={styles.detail}>
                  {won ? `Tomorrow · ${slot.tomorrow}` : kind === "removed" ? task.label : task.instruction}
                </span>
              </span>
              {won ? <CircleCheck className="text-gold-300" size={21} aria-hidden />
                : <ChevronRight className="text-gold-300" size={20} aria-hidden />}
            </Link>
          );
        })}
      </div>
      <div className={styles.more}>
        <button onClick={showCourse}>See all 30 missions</button>
        {needsSet && <button onClick={setArrived}>My set has arrived</button>}
      </div>
    </main>
  );
}
