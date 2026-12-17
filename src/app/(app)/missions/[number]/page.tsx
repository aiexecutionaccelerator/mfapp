"use client";

import { Check, History } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { isDemo } from "@/lib/env";
import { CARDS, cardFor, allyFor, nextRival } from "@/content/cards";
import CardStrike from "@/components/game/CardStrike";
import CollectibleCard from "@/components/game/CollectibleCard";
import MissionTrack from "@/components/MissionTrack";
import NavAction from "@/components/NavAction";
import ReminderPrompt from "@/components/ReminderPrompt";
import CompletionMedal from "@/components/motion/CompletionMedal";
import { ContextPanels } from "@/components/mission/ContextPanels";
import PartRecap, { RECAP_AFTER } from "@/components/mission/PartRecap";
import { GainSummary } from "@/components/game/Level";
import { gainFrom } from "@/lib/game";
import MissionVideo from "@/components/MissionVideo";
import MissionForm, { type FormMode } from "@/components/mission/MissionForm";
import Button from "@/components/ui/Button";
import Disclosure from "@/components/ui/Disclosure";
import Eyebrow from "@/components/ui/Eyebrow";
import GlassCard from "@/components/ui/GlassCard";
import Headline from "@/components/ui/Headline";
import Spinner from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { getMissionDef, stageOf, type MissionDef } from "@/content/missions";
import { getMissionDefV1 } from "@/content/missions-v1";
import { TRIGGERS, TRIGGER_ORDER } from "@/content/triggers";
import { track } from "@/lib/analytics";
import {
  KIND_LABELS,
  isLegacy,
  isLive,
  recordFor,
  recordText,
  successLine,
} from "@/lib/curriculum";
import { store, useAppData } from "@/lib/data/store";
import type { Mission } from "@/lib/data/types";
import {
  MISSION_COUNT,
  completedMissionNumbers,
  hasSet,
  nextMissionNumber,
} from "@/lib/stats";
import { formatDate, formatDay } from "@/lib/utils";

/**
 * The one reusable Mission template: every Mission renders through here,
 * driven by `content/missions.ts` (curriculum revision 2), the rules in
 * `lib/curriculum.ts`, and his records.
 *
 * Order: back, N of 30 and saved state · stage, a faded rule, title and
 * hook · the S, T, A, R steps · the save. (The S.T.A.R. reminder link and
 * the "Let's use the S.T.A.R. System" line were removed, 18 Nov: the four
 * steps explain themselves.)
 *
 * A saved record shows as itself (with SAVE CHANGES behind EDIT). A record
 * made under the first curriculum keeps its original wording and says so.
 */
function MissionDetailInner({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const { number } = use(params);
  const router = useRouter();
  const { showToast } = useToast();
  const { profile, missions, drafts, error, refresh } = useAppData();

  const missionNumber = Number(number);
  const def = Number.isInteger(missionNumber)
    ? getMissionDef(missionNumber)
    : undefined;

  const [mode, setMode] = useState<FormMode | null>(null);
  const [justSaved, setJustSaved] = useState<Mission | null>(null);
  // When the success screen appeared. A double tap on Record must not land
  // its second tap on "Continue" and skip the screen.
  const [savedAt, setSavedAt] = useState(0);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    if (!def) router.replace("/missions");
  }, [def, router]);

  useEffect(() => {
    if (def) track("mission_opened", { missionNumber: def.number });
  }, [def]);

  // Only when there is nothing to show. A failed background refresh over
  // data already on screen isn't worth interrupting him for.
  const nothingLoaded = !missions;
  useEffect(() => {
    if (!error || !nothingLoaded) return;
    showToast("Couldn't load this Mission.", { retry: () => void refresh() });
  }, [error, nothingLoaded, refresh, showToast]);

  if (!def || !profile || !missions || !drafts) {
    // The wording is built in, so the Mission shows at once; only his
    // records are on their way. (A bare spinner read as a blank page.)
    if (!def)
      return (
        <main className="flex flex-1 items-center justify-center text-ink-2">
          <Spinner />
        </main>
      );
    return (
      <main className="pt-2 pb-8" aria-busy="true">
        <div className="flex items-center justify-between">
          <NavAction kind="back" href="/missions" />
          <span className="eyebrow text-ink-2">
            MISSION {def.number} OF {MISSION_COUNT}
          </span>
          <span className="w-10" />
        </div>
        <Eyebrow tone="gold" className="mt-6">
          {stageOf(def).label} · Mission {def.number}
        </Eyebrow>
        <div aria-hidden className="rule-fade mt-4" />
        <Headline level={2} className="mt-4">
          {def.title}
        </Headline>
        <p className="mt-3 text-[19px] leading-snug text-ink-0">{def.hook}</p>
        <div aria-hidden className="mt-7 border-t border-[var(--line)]" />
        <div aria-hidden className="mt-7 space-y-4 pl-12">
          <div className="skeleton h-4 w-40 rounded-full" />
          <div className="grid grid-cols-3 gap-2">
            <div className="skeleton h-[128px] rounded-[14px]" />
            <div className="skeleton h-[128px] rounded-[14px]" />
            <div className="skeleton h-[128px] rounded-[14px]" />
          </div>
          <div className="skeleton h-4 w-3/4 rounded-full" />
        </div>
        <span className="sr-only">Loading your records…</span>
      </main>
    );
  }

  const card = cardFor(def.number);
  const record = recordFor(missions, def.number);
  const live = record && isLive(record) ? record : null;
  const removed = record?.status === "completed" && record.removed_at ? record : null;
  const draft = drafts.find((d) => d.mission_number === def.number) ?? null;
  const next = nextMissionNumber(missions, { hasSet: hasSet(profile) });

  /* ---------- just saved ---------- */

  // Shown only for the Mission it belongs to. Continuing to the next Mission
  // just navigates: the success screen stays up until the next Mission
  // replaces it, instead of clearing first and flashing this Mission's saved
  // view in between.
  if (justSaved && justSaved.mission_number === def.number) {
    const done = completedMissionNumbers(missions);
    const allDone = done.size >= MISSION_COUNT;
    if (card) {
      const fullPart = CARDS.every(c => done.has(c.number));
      const unavailable = new Set([...done, ...missions.flatMap(m => m.removed_at && m.mission_number ? [m.mission_number] : [])]);
      const rival = nextRival(card, unavailable, hasSet(profile));
      const more = CARDS.some(c => !unavailable.has(c.number) && (c.number !== 1 || hasSet(profile)));
      return (
        <main className="pt-6 text-center">
          <CardStrike card={card} recordId={justSaved.id} ally={allyFor(card, missions)}>
            {rival && <p className="mb-3 text-[15px] text-gold-300">{card.title} slows the ring against {rival.enemy}.</p>}
            <Link href={rival ? `/missions/${rival.number}` : more ? "/missions" : "/collection"}
              className="bg-gold-gradient flex min-h-14 items-center justify-center rounded-xl font-semibold text-bg-0">
              {rival ? `Face ${rival.enemy} →` : more ? "Next opponent" : "View collection"}
            </Link>
            {!isDemo() && done.size === 1 && <ReminderPrompt />}
          </CardStrike>
          {fullPart && <div className="text-left"><PartRecap after={7} missions={missions} profile={profile}/></div>}
        </main>
      );
    }
    return (
      <main className="fade-in flex flex-1 flex-col pt-10">
        <CompletionMedal quiet={def.kind !== "action"} />
        <Headline className="mt-8 text-center">
          {allDone ? "30-DAY MISSION COMPLETE" : "MISSION COMPLETE."}
        </Headline>
        <p className="font-display gold-shimmer mt-4 text-center text-[26px] leading-snug">
          {successLine(def, justSaved)}
        </p>
        <p className="mt-5 text-center text-[17px] text-ink-1">
          {allDone
            ? "Keep going. Log what you practice next in Activate."
            : "It's in your Proof Log."}
        </p>
        <GainSummary gain={gainFrom(missions, justSaved)} />
        <div className="mt-8 rise-in" style={{ animationDelay: "400ms" }}>
          <div className="flex items-baseline justify-between">
            <span className="eyebrow text-ink-2">YOUR 30</span>
            <span className="font-display text-[20px] text-ink-0">
              {done.size}
              <span className="text-ink-2">/{MISSION_COUNT}</span>
            </span>
          </div>
          <MissionTrack className="mt-2" completed={done} next={next} fresh={def.number} />
        </div>
        {/* His first finished Mission is the moment to offer the reminder. */}
        {done.size === 1 && <ReminderPrompt />}
        {RECAP_AFTER.has(def.number) && (
          <PartRecap after={def.number} missions={missions} profile={profile} />
        )}
        <div className="mt-10">
          {allDone ? (
            <Button
              onClick={() => {
                if (performance.now() - savedAt < 700) return;
                router.push("/personal-code");
              }}
            >
              VIEW MY PERSONAL CODE
            </Button>
          ) : (
            <Button
              onClick={() => {
                if (performance.now() - savedAt < 700) return;
                router.push(next ? `/missions/${next}` : "/missions");
              }}
            >
              {next ? `CONTINUE TO MISSION ${next}` : "BACK TO MISSIONS"}
            </Button>
          )}
        </div>
      </main>
    );
  }

  const status = live
    ? "COMPLETE"
    : removed
      ? "REMOVED"
      : draft
        ? "DRAFT SAVED"
        : "NOT STARTED";

  const intro = (
    <>
      <div className="flex items-center justify-between">
        <NavAction kind="back" href="/missions" />
        <span className="eyebrow text-ink-2">
          MISSION {def.number} OF {MISSION_COUNT}
        </span>
        <span
          className={
            live ? "eyebrow text-[var(--success)]" : draft ? "eyebrow text-gold-300" : "eyebrow text-ink-2"
          }
        >
          {status}
        </span>
      </div>

      <Eyebrow tone="gold" className="mt-6">
        {stageOf(def).label} · Mission {def.number}
      </Eyebrow>
      {/* A faded gold rule between the stage and the title, so the two
          don't read as one block (Antonio, 18 Nov). */}
      <div aria-hidden className="rule-fade mt-4" />
      <Headline level={2} className="mt-4">
        {def.title}
      </Headline>
      <p className="mt-3 text-[19px] leading-snug text-ink-0">{def.hook}</p>

      {/* The one idea this Mission teaches (revision 2.2). */}
      <div className="mt-6 rounded-[16px] border border-[rgba(201,166,72,.3)] bg-[rgba(201,166,72,.06)] px-4 py-4">
        <p className="eyebrow text-gold-300">The idea</p>
        <p className="mt-2 text-[17px] leading-snug text-ink-0">{def.idea}</p>
        {def.intro && (
          // One font size in the idea box (Antonio, 25 Nov).
          <p className="mt-3 text-[17px] leading-snug text-ink-0">{def.intro}</p>
        )}
      </div>

      {/* The Define Missions keep all three definitions one tap away, so he
          needn't hunt for them in Settings (Antonio, 23 Nov). */}
      {def.kind === "code" && def.number <= 4 && (
        <Disclosure label="All three Scent Triggers" className="mt-3">
          <dl className="space-y-3 px-4 pb-4">
            {TRIGGER_ORDER.map((t) => (
              <div key={t}>
                <dt className="eyebrow text-gold-300">{TRIGGERS[t].name}</dt>
                <dd className="mt-1 text-[15px] leading-snug text-ink-0">
                  {TRIGGERS[t].definition}
                  <span className="mt-1 block text-[13px] text-ink-2">{TRIGGERS[t].words}</span>
                </dd>
              </div>
            ))}
          </dl>
        </Disclosure>
      )}

      {/* Antonio's answer (19 Nov): the video sits at the top of every
          Mission that has one. No video, nothing here. */}
      {def.youtubeId && (
        <MissionVideo
          youtubeId={def.youtubeId}
          title={def.title}
          missionNumber={def.number}
          label="Watch Antonio explain this first"
        />
      )}
    </>
  );

  const form = (formMode: FormMode, against: Mission | null) => (
    <>
      {(!card || formMode !== "new") && <div aria-hidden className="mt-7 border-t border-[var(--line)]" />}
      <MissionForm
        key={`${formMode}-${against?.updated_at ?? "new"}`}
        def={def}
        mode={formMode}
        record={against}
        draft={formMode === "edit" ? null : draft}
        missions={missions}
        profile={profile}
        onSaved={(saved) => {
          if (formMode === "edit") {
            setMode(null);
            showToast("Changes saved.");
          } else {
            setMode(null);
            setJustSaved(saved);
            setSavedAt(performance.now());
            window.scrollTo({ top: 0 });
          }
        }}
        onCancel={() => setMode(null)}
      />
    </>
  );

  /* ---------- a record that was removed ---------- */

  if (removed) {
    return (
      <main className="pt-2 pb-8">
        {intro}
        <GlassCard className="mt-6">
          <Eyebrow>REMOVED {removed.removed_at ? formatDate(removed.removed_at).toUpperCase() : ""}</Eyebrow>
          <p className="mt-3 text-[17px] leading-relaxed whitespace-pre-wrap text-ink-1">
            {recordText(removed)}
          </p>
          <p className="mt-3 text-[13px] text-ink-2">
            Removed records don&apos;t count. Restore it to bring it back with its
            original date.
          </p>
          <div className="mt-4">
            <Button
              variant="secondary"
              loading={restoring}
              onClick={async () => {
                setRestoring(true);
                try {
                  await store.setRemoved(removed.id, false);
                  showToast("Restored.");
                } catch {
                  showToast("Couldn't restore that. Please try again.");
                } finally {
                  setRestoring(false);
                }
              }}
            >
              RESTORE
            </Button>
          </div>
        </GlassCard>
      </main>
    );
  }

  /* ---------- a saved record ---------- */

  if (live && mode === null) {
    const legacy = isLegacy(live);
    const v1 = legacy ? getMissionDefV1(def.number) : undefined;
    return (
      <main className="pt-2 pb-8">
        {card && !legacy ? (
          <>
            <NavAction kind="back" href="/missions" />
            <Link href={`/log/${live.id}`} className="mx-auto block w-[56%]">
              <CollectibleCard card={card} won />
            </Link>
          </>
        ) : intro}

        {legacy && (
          <div className="mt-6 rounded-[14px] border border-[var(--line)] p-4">
            <p className="eyebrow flex items-center gap-2 text-ink-2">
              <History aria-hidden size={14} />
              SAVED UNDER EARLIER WORDING
            </p>
            <p className="mt-2 text-[14px] leading-snug text-ink-1">
              You completed this Mission when it was{" "}
              <span className="text-ink-0">“{v1?.title ?? "an earlier version"}”</span>
              {v1?.action ? `: ${v1.action}` : "."} Your record stays attached to
              that task, and it still counts.
            </p>
          </div>
        )}

        <RecordCard def={def} record={live} />

        {def.number === 30 && (
          <PartRecap after={30} missions={missions} profile={profile} />
        )}

        {legacy && def.number === 21 && (
          <div className="mt-6">
            <p className="text-[15px] leading-snug text-ink-1">
              Missions 22–25 work on a seven-day aim. Your earlier record
              didn&apos;t have one. Add a current aim; your earlier record is kept.
            </p>
            <div className="mt-3">
              <Button onClick={() => setMode("revise")}>ADD A CURRENT AIM</Button>
            </div>
          </div>
        )}

        {legacy && def.number !== 21 && <RevisedTaskPreview def={def} />}

        <div className="mt-6 space-y-2">
          <Button variant="secondary" onClick={() => setMode("edit")}>
            EDIT
          </Button>
          {card ? (
            <Button onClick={() => router.push("/missions")}>Back to my hand</Button>
          ) : next && next !== def.number && (
            <Button onClick={() => router.push(`/missions/${next}`)}>
              CONTINUE TO MISSION {next}
            </Button>
          )}
        </div>
      </main>
    );
  }

  /* ---------- unfinished, or editing ---------- */

  return (
    <main className="pt-2 pb-8">
      {card && !mode ? (
        <>
          <div className="flex items-center justify-between">
            <NavAction kind="back" href="/missions" />
            <Eyebrow tone="gold">{TRIGGERS[def.recommendedTrigger].provedWith} · {def.time}</Eyebrow>
          </div>
          <div className="my-2 flex items-center gap-4">
            <div className="w-[29%] shrink-0"><CollectibleCard card={card} small /></div>
            <div>
              <Headline level={2}>{card.enemy}</Headline>
              <p className="mt-1 font-serif text-lg leading-tight text-gold-300 italic">“{card.taunt}”</p>
            </div>
          </div>
        </>
      ) : intro}
      {live && mode === "edit" && (
        <p className="mt-4 text-[14px] text-ink-2">
          Editing your saved record. Its original date stays.
        </p>
      )}
      {form(mode ?? "new", live)}
      {card && !mode && (
        <Disclosure className="mt-4" label="About this Mission">
          <p className="text-base text-ink-1">{def.idea}</p>
          <p className="mt-2 text-base">{def.doneWhen}</p>
          {def.youtubeId && <MissionVideo youtubeId={def.youtubeId} title={def.title} missionNumber={def.number} label="Watch Antonio explain this first" />}
        </Disclosure>
      )}
    </main>
  );
}

/** The saved record: kind, value, date, his words, and what it worked toward. */
function RecordCard({ def, record }: { def: MissionDef; record: Mission }) {
  const legacy = isLegacy(record);
  return (
    <GlassCard key={record.id} className="mt-6 border-[rgba(201,166,72,.35)]">
      <div className="flex items-center gap-2">
        <Check aria-hidden size={18} className="text-gold-300" />
        <Eyebrow tone="gold">
          {KIND_LABELS[record.kind ?? def.kind]} · {TRIGGERS[record.trigger].name}
          {record.completed_at ? ` · ${formatDate(record.completed_at)}` : ""}
        </Eyebrow>
      </div>
      {record.focus_area && (
        <p className="eyebrow mt-3 text-ink-2">{record.focus_area.toUpperCase()}</p>
      )}
      <p className="mt-3 text-[19px] leading-relaxed whitespace-pre-wrap text-ink-0">
        {recordText(record)}
      </p>
      {(record.frequency || record.review_date) && (
        <p className="mt-3 text-[14px] text-ink-1">
          {[record.frequency, record.review_date && `Review ${formatDay(record.review_date)}`]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
      {record.photo_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={record.photo_url} alt="Your photo" className="mt-4 w-full rounded-[14px]" />
      )}
      {!legacy && record.context && Object.values(record.context).some(Boolean) && (
        <div className="mt-2">
          <p className="eyebrow mt-4 text-ink-2">WHAT IT WORKED WITH</p>
          <ContextPanels context={record.context} missionNumber={def.number} />
        </div>
      )}
      {record.history?.map((old) => (
        <div key={old.completed_at ?? old.text} className="mt-4 border-t border-[var(--line)] pt-3">
          <p className="eyebrow text-ink-2">
            EARLIER RECORD{old.completed_at ? ` · ${formatDate(old.completed_at)}` : ""}
          </p>
          <p className="mt-1 text-[15px] whitespace-pre-wrap text-ink-1">{old.text}</p>
        </div>
      ))}
    </GlassCard>
  );
}

/** A first-curriculum record can show the revised task, separately. */
function RevisedTaskPreview({ def }: { def: MissionDef }) {
  return (
    <Disclosure className="mt-6" label="See the revised task">
      <p className="text-[15px] leading-snug text-ink-0">{def.action}</p>
      <p className="eyebrow mt-3 text-gold-300">DONE WHEN</p>
      <p className="mt-1 text-[14px] leading-snug text-ink-1">{def.doneWhen}</p>
      <p className="mt-3 text-[13px] text-ink-2">
        You don&apos;t need to redo it. Your earlier record still counts.
      </p>
    </Disclosure>
  );
}

export default function MissionDetailPage(props: {
  params: Promise<{ number: string }>;
}) {
  // Keyed by Mission: moving to another Mission starts it fresh (no stale
  // success screen or half-typed form carried over), and the swap happens
  // only once the next Mission is ready to show.
  const { number } = useParams<{ number: string }>();
  return (
    <Suspense fallback={null}>
      <MissionDetailInner key={number} {...props} />
    </Suspense>
  );
}
