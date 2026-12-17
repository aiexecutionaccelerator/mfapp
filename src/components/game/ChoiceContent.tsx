import { ChevronRight, CircleCheck } from "lucide-react";
import type { Card } from "@/content/cards";
import { TRIGGERS } from "@/content/triggers";
import CollectibleCard from "./CollectibleCard";
import styles from "./hand.module.css";

// Keep the tutorial choices and the real hand visually identical.
export default function ChoiceContent({
  card, done = false, practice = false, draft = false, label = card.task.label,
  detail = card.task.instruction,
}: {
  card: Card;
  done?: boolean;
  practice?: boolean;
  draft?: boolean;
  label?: string;
  detail?: string;
}) {
  return (
    <>
      <span aria-hidden className={styles.art}><CollectibleCard card={card} won={done || practice} small /></span>
      <span className={styles.copy}>
        <span className={styles.suit}>
          {TRIGGERS[card.mission.recommendedTrigger].provedWith}
          {draft && " · Continue"}
          {practice && " · Practice"}
        </span>
        <strong>{label}</strong>
        <span className={styles.detail}>{detail}</span>
      </span>
      {done ? <CircleCheck className="text-gold-300" size={21} aria-hidden />
        : <ChevronRight className="text-gold-300" size={20} aria-hidden />}
    </>
  );
}
