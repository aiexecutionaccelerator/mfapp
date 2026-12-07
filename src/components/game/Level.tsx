"use client";

import { Flame } from "lucide-react";
import Link from "next/link";
import Badge from "@/components/game/Badge";
import {
  ACHIEVEMENTS,
  LEVEL_CAP,
  COURSE_LEVEL,
  type AchievementDef,
  type GameState,
} from "@/lib/game";
import { formatDay } from "@/lib/utils";

/** The level as a small gold hexagon with the number in it. */
export function LevelHex({ level, size = 40 }: { level: number; size?: number }) {
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 40 40" width={size} height={size} className="absolute inset-0" aria-hidden>
        <defs>
          <linearGradient id="lvl-rim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f4dd8a" />
            <stop offset="0.5" stopColor="#9b7a26" />
            <stop offset="1" stopColor="#f4dd8a" />
          </linearGradient>
        </defs>
        <path d="M20 2 36 11v18L20 38 4 29V11Z" fill="#0d1017" stroke="url(#lvl-rim)" strokeWidth="2.2" strokeLinejoin="round" />
      </svg>
      <span className="font-display relative leading-none text-gold-300" style={{ fontSize: size * 0.45 }}>
        {level}
      </span>
    </span>
  );
}

/** A thin gold bar: Missions done out of 30, then progress to the next level. */
export function LevelBar({ game, className }: { game: GameState; className?: string }) {
  const pct =
    game.level >= LEVEL_CAP
      ? 100
      : game.xp === null
        ? Math.round((game.missionsDone / COURSE_LEVEL) * 100)
        : Math.round((game.xp.into / game.xp.need) * 100);
  return (
    <span className={`block h-1.5 overflow-hidden rounded-full bg-[rgba(245,241,232,.1)] ${className ?? ""}`}>
      <span
        className="bg-gold-gradient block h-full rounded-full transition-[width] duration-700"
        style={{ width: `${pct}%` }}
      />
    </span>
  );
}

/** Home, top right: the level and the streak, one tap to Progress. */
export function LevelChip({ game }: { game: GameState }) {
  return (
    <Link
      href="/progress#level"
      aria-label={`Level ${game.level}. ${game.streak}-day streak. Open your progress.`}
      className="glass press flex shrink-0 items-center gap-2 rounded-full py-1 pr-3 pl-1"
    >
      <LevelHex level={game.level} size={30} />
      <span className="flex flex-col gap-1">
        <span className="eyebrow leading-none text-gold-300">LEVEL {game.level}</span>
        <LevelBar game={game} className="w-14" />
      </span>
      {game.streak > 0 && (
        <span className="ml-1 flex items-center gap-0.5 text-[13px] font-semibold text-ink-0">
          <Flame size={14} className={game.streakToday ? "text-[#ff8a1c]" : "text-ink-2"} aria-hidden />
          {game.streak}
        </span>
      )}
    </Link>
  );
}

/** Progress: the level card. */
export function LevelCard({ game }: { game: GameState }) {
  return (
    <section id="level" className="glass mt-8 scroll-mt-24 rounded-[18px] p-5">
      <div className="flex items-center gap-4">
        <LevelHex level={game.level} size={64} />
        <div className="min-w-0 flex-1">
          <p className="eyebrow text-gold-300">Level {game.level}</p>
          <LevelBar game={game} className="mt-2.5" />
          <p className="mt-2 text-[13px] text-ink-2">
            {game.level >= LEVEL_CAP
              ? "The top level."
              : game.xp === null
                ? `${game.missionsDone} of ${COURSE_LEVEL} Missions`
                : `${game.xp.into.toLocaleString()} / ${game.xp.need.toLocaleString()} XP to level ${game.level + 1}. Each Activate action is 100 XP.`}
          </p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-[14px] border border-[var(--line)] p-3">
          <p className="flex items-center gap-1.5 font-display text-[28px] leading-none text-ink-0">
            <Flame size={20} className={game.streak > 0 ? "text-[#ff8a1c]" : "text-ink-2"} aria-hidden />
            {game.streak}
          </p>
          <p className="mt-1 text-[12px] text-ink-2">
            Day streak{game.streak > 0 && !game.streakToday ? " · act today to keep it" : ""}
          </p>
        </div>
        <div className="rounded-[14px] border border-[var(--line)] p-3">
          <p className="font-display text-[28px] leading-none text-ink-0">{game.bestStreak}</p>
          <p className="mt-1 text-[12px] text-ink-2">Best streak</p>
        </div>
      </div>
    </section>
  );
}

/**
 * Progress: the achievements he has earned, then the next three to aim for.
 * Not all 27 at once: a grid of locked badges confused people (Antonio,
 * 25 Nov). Hidden ones appear only once earned.
 */
export function Achievements({ game }: { game: GameState }) {
  const next = ACHIEVEMENTS.filter((a) => !a.hidden && !game.earnedById.has(a.id)).slice(0, 3);
  const ordered = [...game.earned.map((e) => e.def), ...next];
  // Two states only, earned and locked, each with its line of what it's for
  // (Antonio, 7 Dec: the badges needed explaining).
  return (
    <section id="achievements" className="mt-10 scroll-mt-24">
      <p className="eyebrow text-ink-2">Achievements</p>
      <ul className="mt-3 space-y-2">
        {ordered.map((a) => {
          const got = game.earnedById.get(a.id);
          return (
            <li
              key={a.id}
              className="flex items-center gap-3 rounded-[14px] border border-[var(--line)] px-3 py-3"
              aria-label={`${a.name}. ${a.how} ${got ? "Earned." : "Not earned yet."}`}
            >
              <Badge rarity={a.rarity} glyph={a.glyph} earned={Boolean(got)} size={44} />
              <span className="min-w-0 flex-1">
                <span className={`block text-[15px] leading-tight ${got ? "text-ink-0" : "text-ink-2"}`}>{a.name}</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-ink-2">{a.how}</span>
              </span>
              <span className={`shrink-0 text-[12px] ${got ? "text-gold-300" : "text-ink-2"}`}>
                {got ? formatDay(got.at.slice(0, 10)) : "Locked"}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Under a success screen: the new level, and any achievements unlocked. */
export function GainSummary({
  gain,
}: {
  gain: { xp: number; levelUp: number | null; unlocked: AchievementDef[]; after: GameState };
}) {
  if (!gain.xp && !gain.levelUp && !gain.unlocked.length) return null;
  return (
    <div className="rise-in mt-6 flex flex-col items-center gap-3 text-center" style={{ animationDelay: "250ms" }}>
      {gain.xp > 0 && <p className="font-display text-[22px] leading-none text-gold-300">+{gain.xp} XP</p>}
      {gain.levelUp && (
        <p className="flex items-center gap-2 text-[15px] text-ink-0">
          <LevelHex level={gain.levelUp} size={28} /> You reached level {gain.levelUp}
        </p>
      )}
      {gain.unlocked.map((a) => (
        <Link
          key={a.id}
          href="/progress#achievements"
          className="glass press flex items-center gap-3 rounded-[14px] px-3 py-2 text-left"
        >
          <Badge rarity={a.rarity} glyph={a.glyph} earned size={40} />
          <span>
            <span className="eyebrow block text-gold-300">
              Achievement unlocked
            </span>
            <span className="block text-[15px] text-ink-0">{a.name}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
