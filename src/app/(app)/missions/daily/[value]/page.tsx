"use client";

import { Check, ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import CollectibleCard from "@/components/game/CollectibleCard";
import { useLocalDay } from "@/components/game/useLocalDay";
import Button from "@/components/ui/Button";
import Headline from "@/components/ui/Headline";
import Spinner from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { TRIGGERS } from "@/content/triggers";
import { dealHand, PRACTICE_CATEGORY } from "@/lib/dailyHand";
import { store, useAppData } from "@/lib/data/store";
import { hasSet } from "@/lib/stats";

export default function DailyAction() {
  const { value } = useParams<{ value: string }>();
  const { missions, profile, error, refresh } = useAppData();
  const day = useLocalDay();
  const { showToast } = useToast();
  const router = useRouter();
  const saving = useRef(false);
  const [pending, setPending] = useState(false);
  if (!missions || !profile || !day) return error ? <button onClick={refresh}>Retry</button> : <Spinner />;

  const slot = dealHand(missions, hasSet(profile), new Set(), day).find(s => s.value === value);
  const back = <Link href="/missions" className="-ml-2 inline-flex min-h-12 items-center text-[15px] text-ink-1">
    <ChevronLeft size={20} />Back to missions
  </Link>;
  if (slot?.kind !== "practice") return (
    <main>{back}<Headline className="mt-8">{slot?.kind === "done" ? "Done today" : "Choose another mission"}</Headline></main>
  );

  const { task, card, value: trigger } = slot;
  async function confirm() {
    if (saving.current) return;
    saving.current = true;
    setPending(true);
    try {
      await store.logProof({ trigger, action_text: task.log, action_category: PRACTICE_CATEGORY });
      router.replace("/missions");
    } catch {
      saving.current = false;
      setPending(false);
      showToast("Couldn’t save your action. Please try again.");
    }
  }

  return (
    <main>
      <header className="flex items-center justify-between">{back}
        <span className="text-sm text-gold-300">{TRIGGERS[trigger].provedWith}</span>
      </header>
      <section className="mt-5 text-center">
        <div aria-hidden className="mx-auto w-[min(56%,24dvh)]">
          <CollectibleCard card={card} won small />
        </div>
        <Headline className="mt-5 text-balance">{task.label}</Headline>
        <p className="mx-auto mt-2 max-w-[32ch] text-[17px] text-balance text-ink-1">{task.instruction}</p>
        <Button className="mt-6" loading={pending} onClick={confirm}><Check size={19} />I did it</Button>
        <p className="mt-3 text-sm text-ink-1">Practice counts toward your daily streak.</p>
      </section>
    </main>
  );
}
