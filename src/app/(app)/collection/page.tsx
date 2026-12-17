"use client";

import Link from "next/link";
import { ScrollText } from "lucide-react";
import FirstSet from "@/components/game/FirstSet";
import CollectibleCard from "@/components/game/CollectibleCard";
import Headline from "@/components/ui/Headline";
import Spinner from "@/components/ui/Spinner";
import { useFoil } from "@/components/game/foil";
import { CARDS, type Card } from "@/content/cards";
import { useAppData } from "@/lib/data/store";
import { isLive, recordFor } from "@/lib/curriculum";
import { TRIGGERS } from "@/content/triggers";
import { completedMissionNumbers, hasSet } from "@/lib/stats";

function AlbumCard({ card, recordId, label }: {card: Card; recordId?: string; label: string}) {
  const foil = useFoil(recordId);
  return (
    <>
      <CollectibleCard card={card} won={!!recordId} small foil={foil} />
      <span className={`mt-2 block text-[13px] ${recordId ? "text-gold-300" : "text-ink-1"}`}>
        {recordId && `${TRIGGERS[card.mission.recommendedTrigger].provedWith} · `}{foil ? "✦ Shiny" : label}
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
        <Link href="/log" className="flex min-h-11 items-center gap-1 text-sm text-gold-300"><ScrollText size={16}/>My entries</Link>
      </div>
      <div className="mt-4 rounded-2xl border border-gold-300/25 bg-gold-300/5 px-2 py-4">
        <FirstSet done={completedMissionNumbers(missions)} />
      </div>
      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5">
        {collection.map(({ card, record, removed }) => {
          const needsSet = card.number === 1 && !hasSet(profile) && !record && !removed;
          if (needsSet) return (
            <div key={card.number} className="text-center opacity-70">
              <AlbumCard card={card} label="Requires your fragrance set" />
              <Link href="/missions" className="inline-flex min-h-11 items-center text-sm text-gold-300">Go to missions</Link>
            </div>
          );
          return (
            <Link key={card.number} className="press text-center" href={record ? `/log/${record.id}` : `/missions/${card.number}`}>
              <AlbumCard card={card} recordId={record?.id}
                label={record ? "✓ Earned" : removed ? "Restore entry" : card.task.label} />
            </Link>
          );
        })}
      </div>
    </main>
  );
}
