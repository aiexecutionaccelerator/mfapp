"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Check, ChevronLeft, Pencil } from "lucide-react";
import type { Card } from "@/content/cards";
import CollectibleCard from "./CollectibleCard";
import Headline from "@/components/ui/Headline";
import { TRIGGERS, TRIGGER_ORDER } from "@/content/triggers";
import type { Trigger } from "@/lib/data/types";
import { textLimitFor } from "@/lib/curriculum";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";

export default function CardMoves({ card, text, setText, owns, trigger, setTrigger, pending,
  onConfirm, draftState, feedback, children }: {
  card: Card;
  text: string;
  setText: (value: string) => void;
  owns: boolean;
  trigger: Trigger;
  setTrigger: (value: Trigger) => void;
  pending: boolean;
  onConfirm: () => void;
  draftState: string;
  feedback: ReactNode;
  children: ReactNode;
}) {
  const def = card.mission;
  const code = def.kind === "code";
  const [writing, setWriting] = useState(!!text && (!code || !def.starters.includes(text)));
  const [custom, remember] = useState(writing ? text : "");

  function select(line?: string) {
    if (writing) remember(text);
    setText(line ?? custom);
    setWriting(line === undefined);
  }

  return (
    <section>
      <div className="flex items-center justify-between gap-2">
        <Link href="/missions" className="-ml-2 inline-flex min-h-12 items-center text-[15px] text-ink-1">
          <ChevronLeft size={20} />Back to missions
        </Link>
        {owns && def.number !== 1 ? (
          <label className="flex min-h-11 items-center gap-1 text-sm text-ink-1">
            Wear
            <select className="min-h-11 rounded-lg bg-bg-1 px-1 font-semibold text-gold-300"
              aria-label="Fragrance to wear" value={trigger} disabled={pending}
              onChange={e => setTrigger(e.target.value as Trigger)}>
              {TRIGGER_ORDER.map(t => <option key={t} value={t}>{TRIGGERS[t].provedWith}</option>)}
            </select>
          </label>
        ) : <span className="text-sm text-gold-300">{TRIGGERS[trigger].provedWith}</span>}
      </div>
      <div className="mt-3 mb-3 text-center">
        <div aria-hidden className={code ? "mx-auto w-[min(29%,12dvh)]" : "mx-auto w-[min(56%,24dvh)]"}>
          <CollectibleCard card={card} small />
        </div>
        <Headline className="mt-5 text-balance" level={code ? 2 : 1}>{card.task.label}</Headline>
        {!code && <p className="mx-auto mt-2 max-w-[32ch] text-[17px] leading-snug text-balance text-ink-1">
          {card.task.instruction}
        </p>}
      </div>
      {code && (
        <fieldset className="grid gap-2" disabled={pending}>
          <legend className="mb-3 w-full text-center text-[15px] text-ink-1">Choose one answer.</legend>
          {def.starters.map(line => {
            const selected = !writing && text === line;
            return (
              <label key={line} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border p-3 text-[15px] leading-snug ${selected ? "border-gold-500 bg-gold-500/10" : "border-white/15 bg-bg-2"}`}>
                <input type="radio" name="principle" className="size-5 shrink-0 accent-gold-300"
                  checked={selected} onChange={() => select(line)} />
                {line}
              </label>
            );
          })}
        </fieldset>
      )}
      {writing ? (
        <Field autoFocus={!text} label={code ? "My answer" : "Personal note (optional)"} value={text} onChange={setText}
          className="my-3" multiline rows={2} variant="prominent" maxLength={textLimitFor(def.number)}
          placeholder={def.prompt}
          labelClassName="mb-2 block text-sm text-ink-1" />
      ) : (
        <button disabled={pending} onClick={() => select()} className="mx-auto flex min-h-12 items-center justify-center gap-2 text-sm text-gold-300">
          <Pencil size={15} />{code ? "Write my own answer" : "Add a note (optional)"}
        </button>
      )}
      {children}
      {feedback}
      <Button className="mt-3" disabled={code && !text.trim()} loading={pending} onClick={onConfirm}>
        <Check size={19} aria-hidden />{code ? "Save my answer" : "I did it"}
      </Button>
      <p role="status" className="mt-3 text-center text-[14px] text-ink-1">
        {draftState === "failed" ? "Your draft couldn’t save. Keep this screen open."
          : code ? "Your answer is saved with the card." : "Tap when you’re done to collect your card."}
      </p>
    </section>
  );
}
