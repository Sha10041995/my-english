"use client";

import { VOCAB_BY_ID } from "@/content/vocabulary";
import type { Lang } from "@/lib/i18n";
import type { LearnerState } from "@/lib/learning-engine/state";
import { isDue, stageOf, type VocabStage } from "@/lib/vocabulary/srs";
import { Card } from "@/components/ui";

const PLANT: Record<VocabStage, string> = {
  unseen: "🟤",
  encountered: "🌱",
  recognized: "🌿",
  recalled_assisted: "🪴",
  used_independently: "🌳",
  used_multi_context: "🌸",
};

/** The vocabulary model drawn as a garden: a plant only grows with real retrieval or use. */
export function Garden({ state, now, lang }: { state: LearnerState; now: Date; lang: Lang }) {
  const L = (uz: string, en: string) => (lang === "uz" ? uz : en);
  const words = Object.values(state.vocab).filter((v) => VOCAB_BY_ID[v.itemId]);
  return (
    <Card>
      <h2 className="text-lg font-bold">{L("So'z bog'ingiz", "Your word garden")} ({words.length})</h2>
      {words.length === 0 ? (
        <p className="mt-2 text-sm text-muted">{L("Bog' hozircha bo'sh. Bitta o'yin o'ynang va birinchi urug'lar paydo bo'ladi.", "Nothing planted yet. Play one round to plant your first seeds.")}</p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {words.map((v) => (
            <li key={v.itemId} className={`flex min-w-16 flex-col items-center rounded-xl border px-2 py-1.5 ${isDue(v, now) ? "border-sun bg-sun-soft" : "border-line"}`}>
              <span aria-hidden="true" className="text-2xl">{PLANT[stageOf(v)]}</span>
              <span className="text-xs font-semibold">{VOCAB_BY_ID[v.itemId].lemma}</span>
              {isDue(v, now) && <span className="text-xs" title={L("Suv kerak", "Needs water")}>💧</span>}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted">
        {L("🌱 ko'rdingiz → 🌿 tanidingiz → 🪴 esladingiz → 🌳 o'zingiz ishlatdingiz → 🌸 turli joyda ishlatdingiz. 💧 — takrorlash vaqti.", "🌱 met → 🌿 recognised → 🪴 recalled → 🌳 used by you → 🌸 used in different places. 💧 means it is time to revisit.")}
      </p>
    </Card>
  );
}
