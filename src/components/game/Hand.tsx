"use client";

import { ChevronRight, Library } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Wordmark from "@/components/Wordmark";
import { CARDS, dealHand } from "@/content/cards";
import { TRIGGERS } from "@/content/triggers";
import { useToast } from "@/components/ui/Toast";
import { track } from "@/lib/analytics";
import { store } from "@/lib/data/store";
import CollectibleCard from "./CollectibleCard";
import styles from "./hand.module.css";

export default function Hand({ done, removed, drafts, owns, showCourse }: {
  done: Set<number>;
  removed: Set<number>;
  drafts: Set<number>;
  owns: boolean;
  showCourse: () => void;
}) {
  const hand = dealHand(new Set([...done, ...removed]), owns, drafts);
  const earned = CARDS.filter(c => done.has(c.number)).length;
  const router = useRouter();
  const { showToast } = useToast();
  const needsSet = !owns && !done.has(1) && !removed.has(1);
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
      {hand.length ? (
        <>
          <h1 className={styles.heading}>Choose a mission</h1>
          <p className={styles.hint}>Complete one to earn its card.</p>
          <div className={styles.choices}>
            {hand.map(c => (
              <Link key={c.number} className={styles.choice} data-tone={c.tier}
                href={`/missions/${c.number}`}>
                <span aria-hidden className={styles.art}><CollectibleCard card={c} small /></span>
                <span className={styles.copy}>
                  <span className={styles.suit}>
                    {drafts.has(c.number) ? "Continue" : TRIGGERS[c.mission.recommendedTrigger].provedWith}
                  </span>
                  <strong>{c.task.label}</strong>
                  <span className={styles.detail}>{c.task.instruction}</span>
                </span>
                <ChevronRight className="text-gold-300" size={20} aria-hidden />
              </Link>
            ))}
          </div>
        </>
      ) : (
        <section className="my-16 text-center">
          <Library size={38} className="mx-auto mb-4 text-gold-300" />
          <h1 className="font-display text-5xl">Missions complete</h1>
          <p className="my-5 text-ink-1">Your cards are saved.{needsSet && " One more mission is available when your set arrives."}</p>
          <Link href="/collection" className="bg-gold-gradient grid min-h-14 place-items-center rounded-xl font-semibold text-bg-0">View my cards</Link>
        </section>
      )}
      <div className={styles.more}>
        <button onClick={showCourse}>See all 30 missions</button>
        {needsSet && <button onClick={setArrived}>My set has arrived</button>}
      </div>
    </main>
  );
}
