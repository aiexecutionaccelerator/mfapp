"use client";

import { codeLines, liveRecordFor } from "@/lib/curriculum";
import type { Trigger } from "@/lib/data/types";
import { Achievements, LevelCard } from "@/components/game/Level";
import { computeGame } from "@/lib/game";
import Link from "next/link";
import { isDemo } from "@/lib/env";
import DemoBanner from "@/components/DemoBanner";
import { Settings } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Button from "@/components/ui/Button";
import Eyebrow from "@/components/ui/Eyebrow";
import GlassCard from "@/components/ui/GlassCard";
import Headline from "@/components/ui/Headline";
import Spinner from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import CountUp from "@/components/motion/CountUp";
import { useAppData } from "@/lib/data/store";
import { MISSION_COUNT, completedMissionNumbers, computeStats } from "@/lib/stats";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="glass edge-lit min-w-0 rounded-[14px] px-2.5 py-4">
      <p className="font-display text-[34px] leading-none text-ink-0">
        {typeof value === "number" ? <CountUp value={value} /> : value}
      </p>
      <p className="mt-2 truncate text-[13px] text-ink-2">{label}</p>
    </div>
  );
}

export default function ProgressPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const { profile, missions, error, refresh } = useAppData();

  useEffect(() => {
    if (!error) return;
    showToast("Couldn't load your progress.", { retry: () => void refresh() });
  }, [error, refresh, showToast]);

  if (!missions) {
    return (
      <main className="flex flex-1 items-center justify-center text-ink-2">
        <Spinner />
      </main>
    );
  }

  const stats = computeStats(missions);
  const game = computeGame(missions);
  // One record per completed Mission, counted by the scent he chose.
  const byScent: Record<Trigger, number> = { honor: 0, courage: 0, commitment: 0 };
  for (const n of completedMissionNumbers(missions)) {
    const record = liveRecordFor(missions, n);
    if (record) byScent[record.trigger] += 1;
  }
  const complete = stats.missionsCompleted >= MISSION_COUNT;

  return (
    <main className="pt-4 pb-8">
      <div className="flex items-center justify-between gap-3">
        <Headline>Profile</Headline>
        <Link href="/settings" className="flex min-h-11 items-center gap-2 text-sm text-gold-300"><Settings size={18} />Settings</Link>
      </div>
      {isDemo() && <DemoBanner />}
      {profile?.display_name && <p className="mt-2 break-words text-ink-1">{profile.display_name}</p>}

      {!complete && <Link href="/activate" className="mt-4 inline-flex min-h-11 items-center text-[15px] text-gold-300">
        Log an action outside the missions →
      </Link>}
      <LevelCard game={game} />

      {complete && (
        <GlassCard className="mt-6 border-[rgba(201,166,72,.35)]">
          <Eyebrow tone="gold">30-DAY MISSION COMPLETE</Eyebrow>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-1">
            Keep going. Log each repetition of your practice in Activate.
          </p>
          <div className="mt-5">
            <Button onClick={() => router.push("/activate")}>
              Log another action
            </Button>
          </div>
        </GlassCard>
      )}

      {/* Missions by the scent he wore for each. One per completed Mission,
          so the three always add up to the level (Antonio, 7 Dec: one
          number, nothing that needs explaining). */}
      <p className="eyebrow mt-8 text-ink-2">Missions by scent</p>
      <div className="stagger mt-3 grid grid-cols-3 gap-2">
        <Stat label="Honor" value={byScent.honor} />
        <Stat label="Courage" value={byScent.courage} />
        <Stat label="Commitment" value={byScent.commitment} />
      </div>

      {/* Only once there's a code to view: Mission 2 writes its first line. */}
      {codeLines(missions).some((line) => line.value) && (
        <Button
          className="btn-shine mt-6 min-h-16 text-[17px]"
          onClick={() => router.push("/personal-code")}
        >
          VIEW MY PERSONAL CODE
        </Button>
      )}

      <Achievements game={game} />
    </main>
  );
}
