"use client";

import { ArrowRight, ChevronRight, Library, Zap } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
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
  const [choice, pick] = useState<number | null>(null);
  const router = useRouter();
  const { showToast } = useToast();
  const touch = useRef<number | null>(null);
  const initial = hand.find(c => drafts.has(c.number)) ?? hand.find(c => c.number === 6) ?? hand[0];
  const current = hand.find(c => c.number === choice) ?? initial;
  const active = hand.indexOf(current);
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
          {earned} of {CARDS.length} earned <ChevronRight size={15} />
        </Link>
      </header>
      {!current ? (
        <section className="my-16 text-center">
          <Library size={38} className="mx-auto mb-4 text-gold-300" />
          <h1 className="font-display text-5xl">Hand complete</h1>
          <p className="my-5 text-ink-1">Your collection holds your cards and entries.{needsSet && " You can play the setup card when your set arrives."}</p>
          <Link href="/collection" className={styles.primary}>View collection</Link>
        </section>
      ) : (
        <>
          <h1 className={styles.heading}>{hand.length > 1 ? "Choose your card" : "Last card"}</h1>
          <p className="text-center text-[14px] text-ink-1">Finish the mission to keep the card.</p>
          <div className={styles.fan}
            onTouchStart={e => { touch.current = e.touches[0].clientX; }}
            onTouchCancel={() => { touch.current = null; }}
            onTouchEnd={e => {
              if (touch.current === null) return;
              const delta = touch.current - e.changedTouches[0].clientX;
              if (Math.abs(delta) > 38) pick(hand[(active + Math.sign(delta) + hand.length) % hand.length].number);
              touch.current = null;
            }}>
            {hand.map((c, i) => {
              let side = i - active;
              if (hand.length === 3 && Math.abs(side) === 2) side = -Math.sign(side);
              return (
                <button key={c.number} data-side={side}
                  aria-label={`${i === active ? "Play card:" : "Choose"} ${c.enemy}. ${c.challenge}`}
                  onClick={() => i === active ? router.push(`/missions/${c.number}`) : pick(c.number)}>
                  <CollectibleCard card={c}/>
                </button>
              );
            })}
          </div>
          {hand.length > 1 && <div className={styles.choices} role="group" aria-label="Choose a Mission">
            {hand.map(c => (
              <button key={c.number} onClick={() => pick(c.number)} aria-pressed={current === c}>
                <span>{TRIGGERS[c.mission.recommendedTrigger].provedWith}</span>
                <span>{c.enemy}</span>
              </button>
            ))}
          </div>}
          <div aria-live="polite" className="mt-4">
            <Link href={`/missions/${current.number}`} className={styles.primary}>
              {drafts.has(current.number) ? "Resume mission" : "Play this card"} <ArrowRight size={19}/>
            </Link>
          </div>
        </>
      )}
      <div className={styles.more}>
        <button onClick={showCourse}><Library size={16} />All Missions</button>
        <Link href="/activate"><Zap size={16}/>Activate</Link>
      </div>
      {needsSet && <button onClick={setArrived} className="mx-auto flex min-h-11 items-center gap-1 text-sm text-ink-1">My set is here <ChevronRight size={15}/></button>}
    </main>
  );
}
