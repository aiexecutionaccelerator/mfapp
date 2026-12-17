"use client";

import Link from "next/link";
import { ScrollText } from "lucide-react";
import CollectibleCard from "@/components/game/CollectibleCard";
import Headline from "@/components/ui/Headline";
import Spinner from "@/components/ui/Spinner";
import { useFoil } from "@/components/game/foil";
import { CARDS, type Card } from "@/content/cards";
import { useAppData } from "@/lib/data/store";
import { isLive, recordFor } from "@/lib/curriculum";
import { hasSet } from "@/lib/stats";

function AlbumCard({ card, recordId, label }: {card: Card; recordId?: string; label: string}) {
  const foil = useFoil(recordId);
  return (
    <>
      <CollectibleCard card={card} won={!!recordId} small foil={foil} />
      <span className={`mt-2 block text-[13px] ${recordId ? "text-gold-300" : "text-ink-1"}`}>
        {foil ? "✦ Foil" : label}
      </span>
    </>
  );
}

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
      <p className="mt-2 text-[15px] text-ink-1">{collection.some(c => c.record) ? "Open an earned card to read your entry or try for foil." : "Beat an opponent to earn their card. A perfect strike adds foil."}</p>
      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5">
        {collection.map(({ card, record, removed }) => {
          const needsSet = card.number === 1 && !hasSet(profile) && !record && !removed;
          return (
            <Link key={card.number} className="press text-center" href={record ? `/log/${record.id}` : needsSet ? "/missions" : `/missions/${card.number}`}>
              <AlbumCard card={card} recordId={record?.id}
                label={record ? "✓ Earned" : removed ? "Restore entry" : needsSet ? "Needs your set" : card.challenge} />
            </Link>
          );
        })}
      </div>
    </main>
  );
}
