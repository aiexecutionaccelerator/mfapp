import type { Mission } from "@/lib/data/types";
import { TRIGGER_ORDER } from "@/content/triggers";
import type { Rarity } from "@/lib/game";
import { getMissionDef } from "@/content/missions";

export const STONES: Record<Rarity, string> = {
  normal: "slate", magic: "jade", rare: "lapis", unique: "amber",
};

// These labels describe the task even when the art and card name are hidden.
// A short activity label can be saved when the player confirms an action
// without adding a personal note. Code cards always require a real choice.
const tasks: Record<number, { label: string; instruction: string; log?: string }> = {
  1: { label: "Set out your bottles", instruction: "Put your fragrance where you’ll see it every morning.", log: "Set out my fragrance for the morning." },
  2: { label: "What does honor mean to you?", instruction: "Choose one way you’ll be honest or fair." },
  3: { label: "What does courage mean to you?", instruction: "Choose what you’ll do when you feel afraid." },
  4: { label: "What will you stick to?", instruction: "Choose a promise you want to keep." },
  5: { label: "Thank someone", instruction: "Tell someone what they did and how it helped you.", log: "Thanked someone for their help." },
  6: { label: "Start a task", instruction: "Take the first step on something you’ve put off. Even one line counts.", log: "Started a task I’d been putting off." },
  7: { label: "Keep a promise", instruction: "Do one thing you said you’d do, like calling someone back.", log: "Kept a promise I made." },
};

// Only the character pair belongs to the Mission. The other layers are shared.
function card(number: number, tier: Rarity, enemy: string, challenge: string, title: string, flavor: string) {
  const mission = getMissionDef(number)!;
  return { number, tier, enemy, challenge, title, flavor, mission, task: tasks[number] };
}

export const CARDS = [
  card(1, "normal", "Out of sight", "Give your bottles a place.", "The Keeper", "A daily ritual starts with a place."),
  card(2, "rare", "The Mask", "Define honor in your words.", "Integrity", "Your word holds up in private."),
  card(3, "magic", "The Doubt", "Decide what courage means.", "The Brave", "Fear can come along for the ride."),
  card(4, "normal", "The Drift", "Decide how you’ll show up.", "Steadfast", "You know what to do on a hard day."),
  card(5, "magic", "The Ego", "Give someone credit.", "The Giver", "Someone knows their work mattered."),
  card(6, "rare", "Tomorrow", "Start a task you’ve put off.", "First Move", "The hardest step is behind you."),
  card(7, "unique", "The Clock", "Keep one small promise.", "The Finisher", "You kept your word today."),
];

export type Card = (typeof CARDS)[number];
export const cardFor = (n: number) => CARDS.find((card) => card.number === n);

const dealOrder = [5, 6, 7, 2, 3, 4, 1];

// Most recent victory in the same suit joins the next fight. A replay
// cannot be its own ally, and removed entries don't grant a bonus.
export function allyFor(card: Card, records: readonly Mission[]) {
  const suit = card.mission.recommendedTrigger;
  const matches = records.filter(m => m.status === "completed" && !m.removed_at && m.mission_number
    && m.mission_number !== card.number && cardFor(m.mission_number)?.mission.recommendedTrigger === suit);
  matches.sort((a, b) => (b.completed_at ?? "").localeCompare(a.completed_at ?? ""));
  return cardFor(matches[0]?.mission_number ?? 0);
}

// Start with a concrete action for each scent. Refill that spot with the
// corresponding code card. The bottle setup is playable once the set arrives.
export function dealHand(done: Set<number>, owns: boolean, drafts: Set<number>) {
  const playable = dealOrder
    .filter((n) => !done.has(n) && (n !== 1 || owns))
    .map((n) => cardFor(n)!)
    .sort((a,b) => Number(drafts.has(b.number)) - Number(drafts.has(a.number)));
  const hand = playable.filter((c, i) => playable.findIndex(
    (other) => other.mission.recommendedTrigger === c.mission.recommendedTrigger,
  ) === i);
  for (const c of playable) {
    if (hand.length >= 3) break;
    if (!hand.includes(c)) hand.push(c);
  }
  return hand.sort((a, b) => TRIGGER_ORDER.indexOf(a.mission.recommendedTrigger)
    - TRIGGER_ORDER.indexOf(b.mission.recommendedTrigger));
}
