"use client";

import { useRef, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Bar, Button, Card, Notice, Pill } from "@/components/ui";
import { STORY } from "@/content/games";
import { detectIssues, applyFixes } from "@/lib/assessment/text-rules";
import { buildRound, checkBuild, checkOwn, GAME_GRAMMAR_ID, GAME_WORDS_ID, roundsPlayed, type Step } from "@/lib/games/round";
import { isMuted, playCue, setMuted } from "@/lib/games/sound";
import type { RetrievalMode } from "@/lib/vocabulary/srs";
import { useSpeaker } from "@/lib/speech-client";
import { Garden } from "./Garden";

interface Log {
  retrievals: { itemId: string; mode: RetrievalMode; success: boolean }[];
  used: string[];
  met: string[];
  pairs: boolean[];
}

const emptyLog = (): Log => ({ retrievals: [], used: [], met: [], pairs: [] });

export function PlayView() {
  const { state, lang, now, recordAttempt } = useApp();
  const L = (uz: string, en: string) => (lang === "uz" ? uz : en);
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [index, setIndex] = useState(0);
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [combo, setCombo] = useState(0);
  const [done, setDone] = useState<{ xp: number; correct: number; total: number; used: number } | null>(null);
  const [muted, setMutedState] = useState(() => isMuted());
  const log = useRef<Log>(emptyLog());
  const startedAt = useRef(0);

  const played = roundsPlayed(state);

  function start() {
    log.current = emptyLog();
    startedAt.current = Date.now();
    setSteps(buildRound(state, new Date()));
    setIndex(0);
    setVerdict(null);
    setCombo(0);
    setDone(null);
  }

  const record = (write: (l: Log) => void) => write(log.current);

  function judge(ok: boolean) {
    const nextCombo = ok ? combo + 1 : 0;
    setCombo(nextCombo);
    setVerdict(ok);
    playCue(ok ? "good" : "soft", nextCombo);
  }

  function next() {
    if (!steps) return;
    setVerdict(null);
    if (index + 1 < steps.length) return setIndex(index + 1);
    finish();
  }

  function finish() {
    const { retrievals, used, met, pairs } = log.current;
    const seconds = (Date.now() - startedAt.current) / 1000;
    const wordTries = retrievals.length + used.length;
    const wordOk = retrievals.filter((r) => r.success).length + used.length;
    let xp = 0;
    if (wordTries) {
      xp += recordAttempt({
        activityId: GAME_WORDS_ID, kind: "review", skill: "vocabulary", level: "A2", score: wordOk / wordTries,
        durationSeconds: seconds, source: "auto-graded", note: "game round",
        encounteredVocab: met, retrievals, independentVocab: used, units: wordTries, skipSkillUpdate: true,
      }).xpGained;
    }
    if (pairs.length) {
      const pattern = steps!.find((s) => s.kind === "insight");
      xp += recordAttempt({
        activityId: GAME_GRAMMAR_ID, kind: "review", skill: "grammar", level: pattern?.kind === "insight" ? pattern.pattern.level : "A2",
        score: pairs.filter(Boolean).length / pairs.length, durationSeconds: seconds, source: "auto-graded", note: "pattern game",
      }).xpGained;
    }
    playCue("win");
    setDone({ xp, correct: wordOk + pairs.filter(Boolean).length, total: wordTries + pairs.length, used: used.length });
    setSteps(null);
  }

  const step = steps?.[index];

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold">{L("O'yin", "Play")}</h1>
        <button type="button" className="min-h-11 rounded-xl border border-line px-3 text-sm" aria-pressed={muted} onClick={() => { setMuted(!muted); setMutedState(!muted); }}>
          {muted ? L("🔇 Ovozsiz", "🔇 Muted") : L("🔊 Ovozli", "🔊 Sound on")}
        </button>
      </div>

      {step ? (
        <>
          <div className="flex items-center gap-3">
            <Bar value={index / steps!.length} label={L("Raund", "Round")} tone="leaf" />
            {combo >= 2 && <Pill tone="sun">🔥 ×{combo}</Pill>}
          </div>
          <StepCard key={index} step={step} verdict={verdict} lang={lang} record={record} judge={judge} next={next} />
          <button type="button" className="justify-self-center text-sm text-muted underline" onClick={() => setSteps(null)}>{L("To'xtatish", "Stop")}</button>
        </>
      ) : (
        <>
          <Card className="pop-in grid gap-3 text-center">
            {done && (
              <>
                <p aria-hidden="true" className="text-5xl">🎉</p>
                <p className="text-xl font-extrabold">{done.correct}/{done.total} · +{done.xp} XP</p>
                {done.used > 0 && <p className="text-sm font-semibold text-leaf">{L("So'zni o'z gapingizda ishlatdingiz!", "You used a word in your own sentence!")}</p>}
              </>
            )}
            {played > 0 && (
              <div className="rounded-xl bg-night p-4 text-left text-white">
                <p className="text-xs uppercase tracking-widest text-sun">{L(`Hikoya · ${Math.min(played, STORY.length)}-qism`, `Story · part ${Math.min(played, STORY.length)}`)}</p>
                <p className="mt-2 text-lg leading-relaxed">{STORY[Math.min(played, STORY.length) - 1].en}</p>
                {lang === "uz" && <details className="mt-1 text-sm text-[#b9c2dc]"><summary className="cursor-pointer">Tarjima</summary>{STORY[Math.min(played, STORY.length) - 1].uz}</details>}
              </div>
            )}
            <Button className="min-h-16 text-lg" onClick={start}>
              ▶ {done ? L("Keyin nima bo'ldi? Yana o'ynash", "What happens next? Play again") : L("O'ynash", "Play")}
            </Button>
            <p className="text-sm text-muted">{L("Taxminan 1–2 daqiqa. Hech narsa yodlamaysiz, tanlash ham shart emas.", "About 1–2 minutes. Nothing to memorise, nothing to choose first.")}</p>
          </Card>
          <Garden state={state} now={now} lang={lang} />
        </>
      )}
    </div>
  );
}

function StepCard({ step, verdict, lang, record, judge, next }: { step: Step; verdict: boolean | null; lang: "uz" | "en"; record: (write: (l: Log) => void) => void; judge: (ok: boolean) => void; next: () => void }) {
  const L = (uz: string, en: string) => (lang === "uz" ? uz : en);
  const { speak, supported } = useSpeaker();
  const [picked, setPicked] = useState<number[]>([]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [hint, setHint] = useState(false);
  const answered = verdict !== null;

  const listen = (line: string) =>
    supported && (
      <button type="button" onClick={() => void speak([{ text: line, rate: 0.85 }])} className="min-h-11 rounded-xl border border-line px-3 text-sm font-semibold text-brand">
        🔊 {L("Eshitish", "Hear it")}
      </button>
    );
  const option = (label: string, right: string, onPick: () => void) => (
    <button key={label} type="button" disabled={answered} onClick={() => { setChosen(label); onPick(); }}
      className={`min-h-14 rounded-xl border-2 px-4 py-3 text-lg font-semibold ${answered && label === right ? "border-leaf bg-leaf-soft" : chosen === label ? "border-berry bg-berry-soft" : "border-line hover:border-brand"}`}>
      {label}
    </button>
  );
  const continueButton = <Button className="min-h-14 w-full text-base" onClick={next}>{L("Davom etish", "Continue")} →</Button>;

  if (step.kind === "meet") {
    return (
      <Card className="pop-in grid gap-3 text-center">
        <Pill tone="leaf">{L("🌱 Yangi urug'", "🌱 New seed")}</Pill>
        <p className="text-3xl font-extrabold">{step.item.lemma}</p>
        <p className="text-lg">“{step.item.example}”</p>
        <div className="flex flex-wrap justify-center gap-2">
          {listen(step.item.example)}
          <button type="button" onClick={() => setHint(true)} className="min-h-11 rounded-xl border border-line px-3 text-sm">{L("Nima degani?", "What does it mean?")}</button>
        </div>
        {hint && <p role="status" className="rounded-xl bg-brand-soft p-3">{lang === "uz" ? step.item.meaningUz : step.item.meaningEn}</p>}
        <Button className="min-h-14 text-base" onClick={() => { record((l) => l.met.push(step.item.id)); next(); }}>{L("Davom etish", "Continue")} →</Button>
      </Card>
    );
  }

  if (step.kind === "gap") {
    const answer = (ok: boolean) => { record((l) => l.retrievals.push({ itemId: step.item.id, mode: "recognition", success: ok })); judge(ok); };
    return (
      <Card className="pop-in grid gap-3">
        <p className="text-sm font-bold text-muted">{L("Qaysi biri mos?", "Which one fits?")}</p>
        <p className="text-xl leading-relaxed">{step.before}<span className="mx-1 inline-block min-w-16 border-b-4 border-brand text-center font-bold">{answered ? step.answer : "\u00a0"}</span>{step.after}</p>
        <div className="grid gap-2">{step.options.map((o) => option(o, step.answer, () => answer(o === step.answer)))}</div>
        {answered ? (
          <>
            <p role="status" className="text-sm">{verdict ? "✅" : "💡"} <strong>{step.item.lemma}</strong> = {lang === "uz" ? step.item.meaningUz : step.item.meaningEn}</p>
            <div>{listen(step.item.example)}</div>
            {continueButton}
          </>
        ) : (
          <Button variant="ghost" onClick={() => answer(false)}>{L("Bilmayman", "I don't know")}</Button>
        )}
      </Card>
    );
  }

  if (step.kind === "build") {
    const chosenWords = picked.map((i) => step.tiles[i]);
    const answer = (ok: boolean) => { record((l) => l.retrievals.push({ itemId: step.item.id, mode: "assisted", success: ok })); judge(ok); };
    return (
      <Card className="pop-in grid gap-3">
        <p className="text-sm font-bold text-muted">{L("🧩 Gapni yig'ing", "🧩 Build the sentence")}</p>
        <p className="text-sm">{L("Kalit so'z ma'nosi", "Key word meaning")}: {lang === "uz" ? step.item.meaningUz : step.item.meaningEn}</p>
        <div className="flex min-h-16 flex-wrap gap-2 rounded-xl border-2 border-dashed border-line p-2" aria-label="sentence">
          {picked.map((i) => (
            <button key={i} type="button" disabled={answered} onClick={() => setPicked(picked.filter((x) => x !== i))} className="min-h-11 rounded-lg bg-brand px-3 font-semibold text-white">{step.tiles[i]}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {step.tiles.map((w, i) => !picked.includes(i) && (
            <button key={i} type="button" disabled={answered} onClick={() => { const p = [...picked, i]; setPicked(p); if (p.length === step.tiles.length) answer(checkBuild(p.map((x) => step.tiles[x]), step.target)); }} className="min-h-11 rounded-lg border-2 border-line px-3 font-semibold">{w}</button>
          ))}
        </div>
        {answered ? (
          <>
            <p role="status" className="text-sm">{verdict ? "✅" : "💡"} {step.target}{!verdict && chosenWords.length > 0 && <span className="block text-muted">{L("Siz yig'dingiz", "You built")}: {chosenWords.join(" ")}</span>}</p>
            <div>{listen(step.target)}</div>
            {continueButton}
          </>
        ) : (
          <Button variant="ghost" onClick={() => answer(false)}>{L("Bilmayman", "I don't know")}</Button>
        )}
      </Card>
    );
  }

  if (step.kind === "own") {
    const issues = answered ? detectIssues(text) : [];
    const submit = () => {
      const ok = checkOwn(text, step.item);
      if (ok) record((l) => l.used.push(step.item.id));
      judge(ok);
    };
    return (
      <Card className="pop-in grid gap-3">
        <p className="text-sm font-bold text-muted">{L("🌳 Endi o'zingiz haqingizda", "🌳 Now say something about you")}</p>
        <p className="text-lg">{L("Shu so'z bilan qisqa gap yozing", "Write a short sentence with")}: <strong>{step.item.lemma}</strong></p>
        <p className="text-sm text-muted">{lang === "uz" ? step.item.meaningUz : step.item.meaningEn} · {L("kamida 4 ta so'z", "at least 4 words")}</p>
        <label htmlFor="own" className="sr-only">{L("Gapingiz", "Your sentence")}</label>
        <input id="own" value={text} maxLength={200} disabled={answered} placeholder={`${step.starter}…`} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !answered && text.trim() && submit()} className="w-full rounded-xl border-2 border-line bg-surface p-3 text-lg focus:border-brand" />
        {answered ? (
          <>
            {verdict ? (
              <Notice tone="ok">{issues.length ? <>{L("Zo'r! Yana tabiiyroq", "Great! Even more natural")}: <strong>{applyFixes(text)}</strong></> : L("Zo'r! Bu so'z endi sizniki.", "Great! That word is yours now.")}</Notice>
            ) : (
              <Notice tone="warn">{L("Muammo yo'q. Namuna", "No problem. An example")}: “{step.item.example}”</Notice>
            )}
            {continueButton}
          </>
        ) : (
          <div className="grid gap-2">
            <Button className="min-h-14" disabled={!text.trim()} onClick={submit}>{L("Tayyor", "Done")}</Button>
            <Button variant="ghost" onClick={next}>{L("Bugun yozgim yo'q", "Skip for today")}</Button>
          </div>
        )}
      </Card>
    );
  }

  if (step.kind === "pair") {
    const answer = (ok: boolean) => { record((l) => l.pairs.push(ok)); judge(ok); };
    return (
      <Card className="pop-in grid gap-3">
        <p className="text-sm font-bold text-muted">{L("👂 Qaysi biri to'g'ri eshitiladi?", "👂 Which one sounds right?")}</p>
        <p className="text-sm">{step.pair.uz}</p>
        <div className="grid gap-2">{step.options.map((o) => option(o, step.pair.good, () => answer(o === step.pair.good)))}</div>
        {answered ? (
          <>
            <div>{listen(step.pair.good)}</div>
            {continueButton}
          </>
        ) : (
          <Button variant="ghost" onClick={() => answer(false)}>{L("Bilmayman", "I don't know")}</Button>
        )}
      </Card>
    );
  }

  return (
    <Card className="pop-in grid gap-3 text-center">
      <p aria-hidden="true" className="text-4xl">🔎</p>
      <p className="font-bold">{L("Sezdingizmi?", "Did you notice?")}</p>
      <p className="rounded-xl bg-sun-soft p-4 text-lg font-semibold">{step.pattern.insight[lang]}</p>
      <div className="text-sm text-muted">{step.pattern.pairs.slice(0, 2).map((x) => <p key={x.good}>{x.good}</p>)}</div>
      {continueButton}
    </Card>
  );
}
