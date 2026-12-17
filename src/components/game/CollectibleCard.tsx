import Image from "next/image";
import { STONES, type Card } from "@/content/cards";
import styles from "./cards.module.css";

export default function CollectibleCard({ card, won = false, small = false }: {
  card: Card;
  won?: boolean;
  small?: boolean;
}) {
  const title = won ? card.title : card.enemy;
  return (
    <span className={styles.card}>
      <span className={styles.panel}>
        <Image fill unoptimized alt="" className={styles.stone}
          src={`/images/cards/tiers/${STONES[card.tier]}.png`} />
        <span className={styles.light} />
        <Image fill unoptimized loading={small ? "lazy" : "eager"} alt="" className={styles.figure}
          src={`/images/cards/art/${card.number}-${won ? "victory" : "challenge"}.png`} />
      </span>
      <span className={styles.plate}>
        <span className={styles.name}>{title}</span>
        {!small && <span className={styles.flavor}>{won ? card.flavor : card.challenge}</span>}
      </span>
      <Image fill unoptimized alt="" className={styles.frame} src="/images/cards/frames/bronze.png" />
    </span>
  );
}

export function CardReveal({ card }: { card: Card }) {
  return (
    <div className={styles.reveal}>
      <div aria-hidden className={styles.before}><CollectibleCard card={card}/></div>
      <div className={styles.after}><CollectibleCard card={card} won/></div>
    </div>
  );
}
