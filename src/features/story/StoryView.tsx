"use client";

import { useRef, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Button, LinkButton, Pill } from "@/components/ui";
import { ITEMS, LIVES, START, STORY_NODES, VOICE_OF, type Option, type Who } from "@/content/story";
import { VOCAB_BY_ID } from "@/content/vocabulary";
import { playCue } from "@/lib/games/sound";
import { useSpeaker } from "@/lib/speech-client";
import { seededShuffle } from "@/lib/vocabulary/selection";
import { SceneArt } from "./SceneArt";

const NAMES: Record<Who, string> = { narrator: "", phone: "📱 Message", woman: "Woman", man: "Old man", aziz: "Aziz" };
const ENDINGS_KEY = "linguaquest:endings";

function readEndings(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(ENDINGS_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

interface Run {
  node: string;
  line: number;
  lives: number;
  bag: string[];
  met: string[];
  tries: { itemId: string; mode: "recognition"; success: boolean }[];
}

const newRun = (): Run => ({ node: START, line: 0, lives: LIVES, bag: [], met: [], tries: [] });

export function StoryView() {
  const { lang, recordAttempt } = useApp();
  const L = (uz: string, en: string) => (lang === "uz" ? uz : en);
  const [run, setRun] = useState<Run | null>(null);
  const [endings, setEndings] = useState<string[]>(() => (typeof window === "undefined" ? [] : readEndings()));
  const [picked, setPicked] = useState<number[]>([]);
  const [translate, setTranslate] = useState(false);
  const [wrongPick, setWrongPick] = useState<Option | null>(null);
  const [dead, setDead] = useState(false);
  const startedAt = useRef(0);
  const { speak, cancel } = useSpeaker();

  const say = (nodeId: string, index: number) => {
    const line = STORY_NODES[nodeId].lines[index];
    void speak([{ text: line.en, voice: VOICE_OF[line.who] }]);
  };

  function begin() {
    startedAt.current = Date.now();
    setDead(false);
    setRun(newRun());
    setPicked([]);
    setWrongPick(null);
    say(START, 0);
  }

  function record(r: Run) {
    recordAttempt({
      activityId: "story-ch1", kind: "review", skill: "vocabulary", level: "A1",
      score: r.tries.length ? r.tries.filter((x) => x.success).length / r.tries.length : 0.5,
      durationSeconds: (new Date().getTime() - startedAt.current) / 1000, source: "auto-graded", note: "story chapter 1",
      encounteredVocab: [...new Set(r.met)], retrievals: r.tries, units: r.tries.length, skipSkillUpdate: true,
    });
  }

  function enter(r: Run, nodeId: string) {
    const node = STORY_NODES[nodeId];
    setPicked([]);
    setTranslate(false);
    setWrongPick(null);
    const next = { ...r, node: nodeId, line: 0 };
    setRun(next);
    say(nodeId, 0);
    if (node.ending) {
      record({ ...next, met: [...next.met, ...(node.words ?? [])] });
      const all = [...new Set([...endings, node.ending.id])];
      setEndings(all);
      try {
        localStorage.setItem(ENDINGS_KEY, JSON.stringify(all));
      } catch {
        // endings are just a collectible; fine if storage is blocked
      }
      playCue("win");
    }
  }

  if (!run) {
    return (
      <div className="overflow-hidden rounded-3xl bg-night text-white">
        <SceneArt place="bus" speaker="phone" label="Aziz on the night bus, a phone glowing on the seat" />
        <div className="grid gap-3 p-5 text-center">
          <p className="text-xs uppercase tracking-widest text-sun">{L("1-bob", "Chapter 1")}</p>
          <h1 className="text-3xl font-extrabold">The Phone on the Bus</h1>
          <p className="text-[#b9c2dc]">{L("Siz — Azizsiz. Tunda avtobusda begona telefon topdingiz. Har tanlovingiz hikoyani o'zgartiradi.", "You are Aziz. You find a stranger's phone on a night bus. Every choice changes the story.")}</p>
          <Button className="min-h-16 text-xl" onClick={begin}>▶ {L("Boshlash", "Start")}</Button>
          <p className="text-sm text-[#b9c2dc]">🏁 {L("Topilgan yakunlar", "Endings found")}: {endings.length}/3 · 🔊 {L("ovozni yoqing", "turn sound on")}</p>
          <LinkButton href="/play" variant="secondary">{L("Yoki tezkor so'z o'yini", "Or a quick word round")}</LinkButton>
        </div>
      </div>
    );
  }

  const node = STORY_NODES[run.node];
  const line = node.lines[run.line];
  const more = run.line < node.lines.length - 1;
  const tiles = node.build ? seededShuffle(node.build.target.split(" "), node.build.target) : [];
  const built = picked.map((i) => tiles[i]).join(" ");
  const secret = node.hidden && !wrongPick;

  function advance() {
    const index = run!.line + 1;
    setRun({ ...run!, line: index });
    setTranslate(false);
    say(run!.node, index);
  }

  function apply(o: Option): Run {
    return {
      ...run!,
      lives: run!.lives - (o.wrong ? 1 : 0),
      bag: o.item && !run!.bag.includes(o.item) ? [...run!.bag, o.item] : run!.bag,
      met: [...run!.met, ...(node.words ?? [])],
      tries: node.tests ? [...run!.tries, { itemId: node.tests, mode: "recognition", success: !o.wrong }] : run!.tries,
    };
  }

  function choose(o: Option) {
    const next = apply(o);
    if (!o.wrong) {
      playCue("good");
      return enter(next, o.next);
    }
    playCue("soft");
    setRun(next);
    if (next.lives <= 0) {
      cancel();
      record(next);
      return setDead(true);
    }
    setWrongPick(o);
  }

  function tap(i: number) {
    const now = [...picked, i];
    setPicked(now);
    if (now.length < tiles.length) return;
    if (now.map((x) => tiles[x]).join(" ") === node.build!.target) {
      playCue("good");
      void speak([{ text: node.build!.target, voice: "male" }]);
      // let the learner hear their own line before the scene moves on
      setTimeout(() => enter({ ...run!, met: [...run!.met, ...(node.words ?? [])] }, node.build!.next), 1400);
    } else {
      playCue("soft");
      setTimeout(() => setPicked([]), 700);
    }
  }

  return (
    <div className="overflow-hidden rounded-3xl bg-night text-white">
      <div className="flex items-center justify-between px-4 py-2 text-lg">
        <span aria-label={L(`${run.lives} ta jon`, `${run.lives} lives`)}>{"🪔".repeat(run.lives)}<span className="opacity-20">{"🪔".repeat(LIVES - run.lives)}</span></span>
        <span className="flex gap-1">{run.bag.map((i) => <span key={i} title={ITEMS[i].name[lang]} className="pop-in">{ITEMS[i].icon}</span>)}</span>
        <button type="button" className="min-h-11 text-sm text-[#b9c2dc] underline" onClick={() => { cancel(); setRun(null); }}>{L("Chiqish", "Exit")}</button>
      </div>
      <SceneArt place={node.place} speaker={line.who} label={`Scene: ${node.place}`} />

      {dead ? (
        <div className="grid gap-3 p-5 text-center">
          <p className="text-4xl" aria-hidden="true">🌑</p>
          <p className="text-xl font-bold">{L("Chiroqlar o'chdi. Aziz adashib qoldi.", "The lamps are out. Aziz is lost.")}</p>
          <Button className="min-h-14" onClick={begin}>{L("Qaytadan boshlash", "Try again")}</Button>
        </div>
      ) : (
        <div className="grid gap-3 p-4">
          <div key={`${run.node}-${run.line}`} className="pop-in rounded-2xl bg-white p-4 text-ink">
            {NAMES[line.who] && <p className="text-xs font-bold uppercase text-brand">{NAMES[line.who]}</p>}
            <p className="text-xl font-semibold leading-relaxed">{secret ? "🎧 • • • • • •" : line.en}</p>
            {translate && !secret && <p className="mt-1 text-muted">{line.uz}</p>}
            <div className="mt-2 flex gap-2">
              <button type="button" className="min-h-11 rounded-xl border border-line px-3 text-sm font-semibold text-brand" onClick={() => say(run.node, run.line)}>🔊 {L("Yana", "Again")}</button>
              {lang === "uz" && !secret && <button type="button" className="min-h-11 rounded-xl border border-line px-3 text-sm" onClick={() => setTranslate((x) => !x)}>Tarjima</button>}
            </div>
          </div>

          {node.words && !more && !secret && (
            <div className="flex flex-wrap gap-1.5">{node.words.map((w) => VOCAB_BY_ID[w] && <Pill key={w} tone="sun">🔑 {VOCAB_BY_ID[w].lemma}</Pill>)}</div>
          )}

          {wrongPick ? (
            <>
              <p role="status" className="rounded-xl bg-berry-soft p-3 text-ink">💥 {L("Bir chiroq o'chdi. Aslida shunday deyilgan edi:", "A lamp went out. This is what was said:")} <strong>{node.lines.map((x) => x.en).join(" ")}</strong></p>
              <Button className="min-h-14" onClick={() => enter(run, wrongPick.next)}>{L("Davom etish", "Continue")} →</Button>
            </>
          ) : more ? (
            <Button className="min-h-14 text-lg" onClick={advance}>▶ {L("Keyin-chi?", "Then?")}</Button>
          ) : node.ending ? (
            <div className="grid gap-2 text-center">
              <p className="text-sm uppercase tracking-widest text-sun">{L("Yakun", "Ending")} {endings.length}/3</p>
              <p className="text-2xl font-extrabold">{node.ending.title[lang]}</p>
              <Button className="min-h-14" onClick={begin}>{L("Boshqacha tanlab ko'rish", "Try different choices")}</Button>
              <LinkButton href="/play" variant="secondary">{L("Shu so'zlar bilan o'ynash", "Play with these words")}</LinkButton>
            </div>
          ) : (
            <>
              {node.ask && <p className="font-bold text-sun">{node.ask[lang]}</p>}
              {node.options && (
                <div className="grid gap-2">
                  {seededShuffle(node.options, run.node).map((o) => (
                    <button key={o.label} type="button" onClick={() => choose(o)} className="min-h-14 rounded-xl border-2 border-white/25 bg-white/10 px-4 text-lg font-semibold hover:border-sun">{o.label}</button>
                  ))}
                </div>
              )}
              {node.build && (
                <>
                  <p aria-live="polite" className="min-h-14 rounded-xl border-2 border-dashed border-white/30 p-3 text-lg">{built || "…"}</p>
                  <div className="flex flex-wrap gap-2">
                    {tiles.map((w, i) => !picked.includes(i) && (
                      <button key={i} type="button" onClick={() => tap(i)} className="min-h-12 rounded-xl bg-white px-4 text-lg font-bold text-ink">{w}</button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
