import { cardFor, openingHand, type Card } from "@/content/cards";
import { TRIGGER_ORDER } from "@/content/triggers";
import { isLive } from "@/lib/curriculum";
import type { Mission, Trigger } from "@/lib/data/types";
import { todayLocal } from "@/lib/utils";

export const PRACTICE_CATEGORY = "card-practice";

// Once a value's cards are collected, keep that value playable. These
// count as one-off actions in the existing log, never as extra cards.
type PracticeTask = { label: string; instruction: string; log: string };
const practice: Record<Trigger, PracticeTask[]> = {
  honor: [
    { label: "Give someone credit", instruction: "Tell someone who helped you how they made a difference.", log: "Gave someone credit for helping me." },
    { label: "Give an honest answer", instruction: "Tell someone what you really think, kindly.", log: "Gave someone an honest answer." },
    { label: "Lend a hand", instruction: "Take one small job off someone else’s plate.", log: "Helped someone with a task." },
  ],
  courage: [
    { label: "Ask for help", instruction: "Ask someone for a hand with something you’re stuck on.", log: "Asked for help with something difficult." },
    { label: "Say hello first", instruction: "Start a conversation with someone you don’t know well.", log: "Started a conversation with someone new." },
    { label: "Share an idea", instruction: "Tell someone an idea you’ve been keeping to yourself.", log: "Shared an idea I’d been holding back." },
  ],
  commitment: [
    { label: "Finish a small job", instruction: "Pick one half-done job you can finish in five minutes.", log: "Finished a job I’d left half done." },
    { label: "Make time for a goal", instruction: "Spend five minutes on a goal with your phone put away.", log: "Spent five minutes on my goal without distractions." },
    { label: "Follow up", instruction: "Send a reply you still owe someone.", log: "Sent a reply I owed someone." },
  ],
};

const order = [...openingHand, ...[2, 3, 4, 1].map(n => cardFor(n)!)];
type Slot = { value: Trigger; card: Card } & (
  | { kind: "done"; record: Mission; tomorrow: string }
  | { kind: "mission"; draft: boolean }
  | { kind: "practice"; task: PracticeTask }
  | { kind: "removed" }
);

export function dealHand(missions: Mission[], owns: boolean, drafts: Set<number>, today: string): Slot[] {
  const completed = missions.filter(isLive)
    .sort((a, b) => Date.parse(b.completed_at ?? b.started_at) - Date.parse(a.completed_at ?? a.started_at));
  const removed = new Set(missions.filter(m => m.removed_at).map(m => m.mission_number));

  return TRIGGER_ORDER.map((value): Slot => {
    // The card determines the value. A player can wear a different scent.
    const cards = order.filter(c => c.mission.recommendedTrigger === value && (c.number !== 1 || owns));
    const wins = completed.filter(m => cardFor(m.mission_number ?? 0)?.mission.recommendedTrigger === value);
    const actions = completed.filter(m => m.mission_number === null &&
      m.action_category === PRACTICE_CATEGORY && m.trigger === value);
    const available = cards.filter(c => !removed.has(c.number) && !wins.some(w => w.mission_number === c.number));
    const next = available.find(c => drafts.has(c.number)) ?? available[0];
    const task = practice[value][actions.length % practice[value].length];
    const lastCard = cardFor(wins[0]?.mission_number ?? 0);
    const record = completed.find(m => (wins.includes(m) || actions[0] === m) &&
      m.completed_at && todayLocal(new Date(m.completed_at)) === today);

    if (record && lastCard) {
      return { kind: "done", value, card: lastCard, record, tomorrow: next?.task.label ?? task.label };
    }
    if (next) return { kind: "mission", value, card: next, draft: drafts.has(next.number) };
    if (lastCard) return { kind: "practice", value, card: lastCard, task };
    return { kind: "removed", value, card: cards[0] };
  });
}
