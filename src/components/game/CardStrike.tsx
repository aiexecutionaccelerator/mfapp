"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { RotateCcw, Crosshair } from "lucide-react";
import type { Card } from "@/content/cards";
import CollectibleCard from "./CollectibleCard";
import { awardFoil, useFoil } from "./foil";
import { startStrike, type Hit } from "./strikeEffect";
import styles from "./strike.module.css";

type Phase = "aim" | "burst" | "won";
const periods = { normal: 2180, magic: 1960, rare: 1790, unique: 1530 };

export default function CardStrike({card, recordId, ally, archive = false, children}: {
  card: Card;
  ally?: Card;
  recordId: string;
  archive?: boolean;
  children?: ReactNode;
}) {
  const foil = useFoil(recordId);
  const [phase, setPhase] = useState<Phase>(archive ? "won" : "aim");
  const [hit, setHit] = useState<Hit | null>(null);
  const [round, setRound] = useState(0);
  const source = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLButtonElement>(null);
  const engine = useRef<ReturnType<typeof startStrike>>(null);
  const timer = useRef<number | undefined>(undefined);
  const running = phase !== "won";
  const period = periods[card.tier] * (ally ? 1.4 : 1);

  useEffect(() => {
    if (!running || !source.current || !canvas.current) return;
    engine.current = startStrike(canvas.current, source.current, period, round);
    if (round > 0 || archive) {
      stage.current?.focus({preventScroll:true});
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
    if (result === "perfect") awardFoil(recordId);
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

  const Title = archive ? "h2" : "h1";
  const result = hit === "perfect" ? "Perfect strike" : hit === "early" ? "A little early" : "A little late";
  return (
    <section className={styles.arena} data-phase={phase}>
      {(!archive || running || hit) && (
        <div className={styles.top} aria-live="polite">
          {phase === "aim" ? <>
            <p className={styles.kicker}>{ally ? `✦ ${ally.title} slows the ring` : `${card.enemy} · Card secured`}</p>
            <Title>Time your strike</Title>
            <p>Tap when the white ring meets gold.</p>
          </> : <div className={styles.verdict}>
            <p className={styles.kicker}>{result}</p>
            <Title>{foil ? "✦ Foil edition" : "Card earned"}</Title>
            <p>{card.enemy} → {card.title}</p>
          </div>}
        </div>
      )}
      <button type="button" className={styles.stage} ref={stage}
        aria-label={phase === "aim" ? "Strike " + card.enemy : card.title + (foil ? ", foil" : "") + ". " + card.flavor}
        disabled={phase !== "aim"} onClick={strike}>
        <span aria-hidden className={styles.rays} />
        <span aria-hidden className={styles.winner}><CollectibleCard card={card} won foil={foil} /></span>
        {running && <>
          <span aria-hidden className={styles.shell} ref={source}><CollectibleCard card={card} /></span>
          <canvas ref={canvas} className={styles.effects} aria-hidden />
        </>}
      </button>
      {phase === "aim" && <div className={styles.controls}>
        <button type="button" onClick={strike} className={styles.strike}><Crosshair size={20}/> Strike</button>
        <p className="mt-3 text-sm text-ink-1">{foil ? "Your foil is safe. Go for another perfect hit." : "A perfect strike wins a foil finish."}</p>
      </div>}
      {phase === "won" && <div className={styles.controls}>
        {children}
        <button onClick={replay} type="button" className={styles.retry}>
          <RotateCcw size={15}/>{foil ? "Replay strike" : "Try for foil"}
        </button>
      </div>}
    </section>
  );
}
