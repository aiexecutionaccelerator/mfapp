"use client";

import { useState, type ReactNode } from "react";
import { ArrowLeft, ChevronRight, Pencil, Swords } from "lucide-react";
import type { MissionDef } from "@/content/missions";
import { TRIGGERS, TRIGGER_ORDER } from "@/content/triggers";
import type { Trigger } from "@/lib/data/types";
import { textLimitFor } from "@/lib/curriculum";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";

// The player reviews the exact entry before confirming it. Picking a move
// saves only a draft, so leaving to do the actual task never earns a card.
type Move = [label: string, entry: string];
const actions: Record<number, Move[]> = {
  1: [
    ["Next to my watch", "I put my bottles beside my watch."],
    ["On a bedroom shelf", "I gave my bottles a spot on my bedroom shelf."],
    ["Beside my keys", "I put my bottles next to my keys."],
  ],
  5: [
    ["Thank a friend", "I told a friend what they did that helped me through a hard day."],
    ["Give a teammate credit", "I told my teammate how their work made my job easier."],
    ["Thank someone at home", "I thanked someone at home for a job I usually take for granted."],
  ],
  6: [
    ["Send that message", "I sent the message I kept putting off."],
    ["Book the appointment", "I finally booked the appointment I was avoiding."],
    ["Write the first line", "I opened the document I was avoiding and wrote the first line."],
  ],
  7: [
    ["Return a call", "I promised to call back and made the call."],
    ["Finish a favor", "I finished a job I promised to do for someone."],
    ["Give it five minutes", "I promised myself five minutes of focused work and did all five."],
  ],
};

export default function CardMoves({ def, text, setText, owns, trigger, setTrigger, pending,
  onConfirm, draftState, feedback, children }: {
  def: MissionDef;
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
  const code = def.kind === "code";
  const moves: Move[] = code ? def.starters.map(line => [line, line]) : actions[def.number];
  const [choosing, setChoosing] = useState(!text);
  const selected = moves.find(([, entry]) => entry === text);
  const [writing, setWriting] = useState(!selected);
  const [custom, remember] = useState(selected ? "" : text);

  function choose(move?: Move) {
    if (!selected) remember(text);
    setText(move ? move[1] : selected ? custom : text);
    setWriting(!move);
    setChoosing(false);
  }

  return (
    <section className="mt-3">
      <label className="flex min-h-11 items-center justify-between border-y border-white/10 text-sm text-ink-1">
        {owns ? "Spray your scent" : "Your value"}
        <select className="min-h-11 bg-bg-1 px-2 font-semibold text-gold-300" value={trigger}
          disabled={pending} onChange={e => setTrigger(e.target.value as Trigger)}>
          {TRIGGER_ORDER.map(t => <option key={t} value={t}>{TRIGGERS[t].provedWith}</option>)}
        </select>
      </label>
      {choosing ? (
        <div className="fade-in">
          <p className="eyebrow mt-5 text-gold-300">{code ? "Choose your code" : "Choose your move"}</p>
          <p className="mt-2 leading-snug">{code ? def.prompt : def.action}</p>
          <div className="mt-4 grid gap-2">
            {moves.map((move, i) => (
              <button className="press glass flex min-h-14 items-center gap-3 rounded-xl px-3 py-3 text-left text-[16px] leading-snug"
                key={move[0]} onClick={() => choose(move)}>
                <span className="font-display text-xl text-gold-300">0{i + 1}</span>
                <span className="flex-1">{move[0]}</span><ChevronRight size={18} className="text-gold-300" />
              </button>
            ))}
            <button onClick={() => choose()} className="flex min-h-11 items-center justify-center gap-2 text-sm text-gold-300">
              <Pencil size={15} /> {custom || (!selected && text) ? "Use my own words" : "Write my own"}
            </button>
          </div>
        </div>
      ) : (
        <div className="fade-in">
          <button className="flex min-h-12 items-center gap-2 text-sm text-gold-300" disabled={pending}
            onClick={() => setChoosing(true)}><ArrowLeft size={15}/>Change move</button>
          <h2 className="font-display text-[30px] leading-tight">{code ? def.prompt : selected?.[0] ?? def.title}</h2>
          {!code && <p className="mt-1 text-[16px] leading-snug text-ink-1">{def.doneWhen}</p>}
          {writing ? (
            <Field autoFocus label={code ? "Your code" : def.prompt} value={text} onChange={setText}
              className="my-3" multiline rows={2} variant="prominent" maxLength={textLimitFor(def.number)}
              labelClassName="mb-2 block text-sm text-ink-1" />
          ) : (
            <button className="glass my-4 flex w-full items-center gap-4 rounded-xl p-4 text-left leading-snug"
              disabled={pending} onClick={() => setWriting(true)}>
              <span className="flex-1"><span className="eyebrow mb-2 block text-gold-300">{code ? "My code" : "My entry"}</span>
                {text}</span><Pencil aria-label="Edit" size={16} className="text-gold-300" />
            </button>
          )}
          {children}
          {feedback}
          <Button className="mt-3" disabled={!text.trim()} loading={pending} onClick={onConfirm}>
            <Swords size={19} />{code ? "Lock in my code" : "I did it"}
          </Button>
          <p role="status" className="mt-2 text-center text-[13px] text-ink-1">
            {draftState === "failed" ? "Draft couldn’t save. Keep this screen open."
              : code ? "Save your line to earn a strike." : "Confirm once you’ve done it in real life."}
          </p>
        </div>
      )}
    </section>
  );
}
