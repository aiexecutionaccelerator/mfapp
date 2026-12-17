import { Check, Crown } from "lucide-react";
import { CARDS } from "@/content/cards";
import { TRIGGERS, TRIGGER_ORDER } from "@/content/triggers";

export default function FirstSet({ done }: { done: Set<number> }) {
  const earned = new Set(CARDS.filter(c => done.has(c.number)).map(c => c.mission.recommendedTrigger));
  const complete = earned.size === TRIGGER_ORDER.length;
  const missing = TRIGGER_ORDER.find(value => !earned.has(value));
  return (
    <section aria-label="First set" className="text-center">
      <p className="flex items-center justify-center gap-2 text-[15px] font-semibold text-gold-300">
        {complete ? <><Crown size={19} fill="currentColor" />First set complete</>
          : earned.size === 2 && missing ? `Earn ${TRIGGERS[missing].provedWith} to finish your set` : "Collect one card for each value"}
      </p>
      <ul className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        {TRIGGER_ORDER.map(value => {
          const won = earned.has(value);
          return (
            <li key={value} className={`flex items-center gap-1.5 text-[13px] ${won ? "text-gold-300" : "text-ink-1"}`}>
              <span className={`grid size-4 place-items-center rounded-full border ${won ? "border-gold-300 bg-gold-300 text-bg-0" : "border-white/40"}`}>
                {won && <Check size={12} strokeWidth={3} aria-hidden />}
              </span>
              <span className="sr-only">{won ? "Collected" : "Missing"} </span>{TRIGGERS[value].provedWith}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
