"use client";

import Link from "next/link";
import { ScrollText } from "lucide-react";
import CollectibleCard from "@/components/game/CollectibleCard";
import Headline from "@/components/ui/Headline";
import Spinner from "@/components/ui/Spinner";
import { CARDS } from "@/content/cards";
import { useAppData } from "@/lib/data/store";
import { isLive, recordFor } from "@/lib/curriculum";
import { hasSet } from "@/lib/stats";

export default function Collection() {
  const { missions, profile, error, refresh } = useAppData();
  if (!missions || !profile) return error ? <button onClick={refresh}>Retry</button> : <Spinner />;
  const collection = CARDS.map(card => {
    const entry = recordFor(missions, card.number);
    return { card, record: entry && isLive(entry) ? entry : null, removed: !!entry?.removed_at };
  })
    .sort((a,b) => Number(!!b.record) - Number(!!a.record));
  return (
    <main className="pt-5">
      <div className="flex items-center justify-between">
        <Headline>Collection</Headline>
        <Link href="/log" className="flex min-h-11 items-center gap-1 text-sm text-gold-300"><ScrollText size={16}/>Proof Log</Link>
      </div>
      <p className="mt-2 text-[15px] text-ink-1">{collection.some(c => c.record) ? "Tap an earned card to read your entry." : "Choose a dark card. Complete its mission to reveal the gold edition."}</p>
      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5">
        {collection.map(({ card, record, removed }) => {
          const needsSet = card.number === 1 && !hasSet(profile) && !record && !removed;
          return (
            <Link key={card.number} className="press text-center" href={record ? `/log/${record.id}` : needsSet ? "/missions" : `/missions/${card.number}`}>
              <CollectibleCard card={card} won={!!record} small />
              <span className={`mt-2 block text-[13px] ${record ? "text-gold-300" : "text-ink-1"}`}>
                {record ? "✓ Earned" : removed ? "Restore entry" : needsSet ? "Needs your set" : card.challenge}
              </span>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
