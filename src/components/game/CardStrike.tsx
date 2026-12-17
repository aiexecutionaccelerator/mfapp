"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { RotateCcw, Crosshair } from "lucide-react";
import { CARDS, type Card } from "@/content/cards";
import { TRIGGERS } from "@/content/triggers";
import CollectibleCard from "./CollectibleCard";
import { awardFoil, useFoil } from "./foil";
import { startStrike, type Hit } from "./strikeEffect";
import styles from "./strike.module.css";

type Phase = "ready" | "aim" | "burst" | "won";
const periods = { normal: 2180, magic: 1960, rare: 1790, unique: 1530 };

type StrikeProps = {
  card: Card;
  ally?: Card;
  collected?: number;
  children?: ReactNode;
} & (
  | { preview: true; recordId?: never; archive?: never }
  | { preview?: false; recordId: string; archive?: boolean }
);

export default function CardStrike({card, recordId, ally, collected, archive = false, children, preview}: StrikeProps) {
  const foil = useFoil(recordId);
  const [phase, setPhase] = useState<Phase>(archive ? "won" : "ready");
  const [hit, setHit] = useState<Hit | null>(null);
  const [round, setRound] = useState(0);
  const source = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const engine = useRef<ReturnType<typeof startStrike>>(null);
  const timer = useRef<number | undefined>(undefined);
  const running = phase !== "won";
  const period = periods[card.tier] * (ally ? 1.4 : 1);

  useEffect(() => {
    if (!running || !source.current || !canvas.current) return;
    engine.current = startStrike(canvas.current, source.current, period, round, !archive);
    if (!archive) {
      // Give the original portrait a beat on screen. The reward is already
      // saved, so slow assets or reduced motion must never block navigation.
      let cancelled = false;
      const reveal = () => {
        if (cancelled) return;
        cancelled = true;
        window.clearTimeout(timer.current);
        if (!engine.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          setPhase("won");
          return;
        }
        engine.current.strike();
        setPhase("burst");
        timer.current = window.setTimeout(() => setPhase("won"), 1550);
      };
      const art = Array.from(stage.current?.querySelectorAll("img") ?? []);
      const decoded = art.map(img => img.decode().catch(() => undefined));
      const beat = new Promise<void>(resolve => window.setTimeout(resolve, 300));
      timer.current = window.setTimeout(reveal, 1100);
      void Promise.all([beat, ...decoded]).then(reveal);
      return () => {
        cancelled = true;
        engine.current?.stop();
        engine.current = null;
        window.clearTimeout(timer.current);
      };
    }
    if (round > 0) {
      stage.current?.querySelector("button")?.focus({preventScroll:true});
      stage.current?.scrollIntoView({block:"center", behavior:"instant"});
    }
    return () => {
      engine.current?.stop();
      engine.current = null;
      window.clearTimeout(timer.current);
    };
  }, [running, round, period, archive]);

  function strike() {
    if (phase !== "aim") return;
    const result = engine.current?.strike() ?? "perfect";
    setHit(result);
    if (result === "perfect" && recordId) awardFoil(recordId);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !engine.current) return setPhase("won");
    setPhase("burst");
    timer.current = window.setTimeout(() => setPhase("won"), 1730);
    navigator.vibrate?.(result === "perfect" ? [15, 435, 38, 50, 18] : [12, 442, 22]);
  }

  function replay() {
    setRound(n => n + 1);
    setHit(null);
    setPhase("aim");
  }

  const result = hit === "perfect" ? "Perfect timing" : hit === "early" ? "A little early" : "A little late";
  return (
    <section className={styles.arena} data-phase={phase} data-preview={preview}>
      {preview ? null : !archive ? (
        <div className={styles.top} aria-live="polite">
          <p className={styles.kicker}>{TRIGGERS[card.mission.recommendedTrigger].provedWith} · Mission complete</p>
          <h1>You earned {card.title}</h1>
          <p>{collected} of {CARDS.length} cards collected</p>
        </div>
      ) : (running || hit) && (
        <div className={styles.top} aria-live="polite">
          {phase === "aim" ? <>
            <p className={styles.kicker}>Bonus game</p>
            <h2>Match the rings</h2>
            <p>Tap the card when the white ring touches gold.</p>
          </> : <div className={styles.verdict}>
            <p className={styles.kicker}>{result}</p>
            <h2>{foil ? "Shiny card" : "Try again"}</h2>
            <p>{foil ? "Your card has a shiny finish." : "You still keep your card."}</p>
          </div>}
        </div>
      )}
      <div className={styles.stage} ref={stage}>
        {phase === "aim" && (
          <button className="absolute inset-0 z-10 cursor-crosshair" type="button"
            aria-label="Tap to match the rings" onClick={strike} />
        )}
        <span aria-hidden className={styles.rays} />
        <span aria-hidden={phase !== "won"} className={styles.winner}><CollectibleCard card={card} won foil={foil} /></span>
        {running && <>
          <span aria-hidden className={styles.shell} ref={source}><CollectibleCard card={card} /></span>
          <canvas ref={canvas} className={styles.effects} aria-hidden />
        </>}
      </div>
      {phase === "aim" && <div className={styles.controls}>
        <button type="button" onClick={strike} className={styles.strike}><Crosshair size={20}/> Tap to match</button>
        <p className="mt-3 text-sm text-ink-1">{ally ? "A matching card gives you extra time." : "Match the rings to make your card shine."}</p>
      </div>}
      {(phase === "won" || preview) && <div className={styles.controls} inert={running}>
        {children}
        {archive && <button onClick={replay} type="button" className={styles.retry}>
          <RotateCcw size={15}/>{foil ? "Play again" : hit ? "Try again" : "Play to make this card shine"}
        </button>}
      </div>}
    </section>
  );
}
