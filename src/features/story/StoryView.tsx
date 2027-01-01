"use client";

import { useRef, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Button, LinkButton, Pill } from "@/components/ui";
import { CHAPTERS, ITEMS, LIVES, VOICE_OF, type Chapter, type Option, type Who } from "@/content/story";
import { VOCAB_BY_ID } from "@/content/vocabulary";
import { playCue } from "@/lib/games/sound";
import { useSpeaker } from "@/lib/speech-client";
import { seededShuffle } from "@/lib/vocabulary/selection";
import { SceneArt } from "./SceneArt";

const NAMES: Record<Who, string> = { narrator: "", phone: "📱 Message", woman: "Woman", man: "Man", aziz: "Aziz" };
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
  chapter: Chapter;
  node: string;
  line: number;
  lives: number;
  bag: string[];
  met: string[];
  tries: { itemId: string; mode: "recognition"; success: boolean }[];
}

const newRun = (chapter: Chapter): Run => ({ chapter, node: chapter.start, line: 0, lives: LIVES, bag: [], met: [], tries: [] });

export function StoryView() {
  const { lang, state, recordAttempt } = useApp();
  const L = (uz: string, en: string) => (lang === "uz" ? uz : en);
  const [run, setRun] = useState<Run | null>(null);
  const [endings, setEndings] = useState<string[]>(() => (typeof window === "undefined" ? [] : readEndings()));
  const [picked, setPicked] = useState<number[]>([]);
  const [translate, setTranslate] = useState(false);
  const [wrongPick, setWrongPick] = useState<Option | null>(null);
  const [dead, setDead] = useState(false);
  const startedAt = useRef(0);
  const { speak, cancel } = useSpeaker();

  const finished = (c: Chapter) =>
    endings.some((id) => Object.values(c.nodes).some((n) => n.ending?.id === id)) || state.attempts.some((a) => a.activityId === `story-ch${c.number}` && a.note?.startsWith("ending:"));
  const unlocked = (c: Chapter) => c.number === 1 || finished(CHAPTERS[c.number - 2]);
  const endingCount = (c: Chapter) => Object.values(c.nodes).filter((n) => n.ending && endings.includes(n.ending.id)).length;

  const say = (chapter: Chapter, nodeId: string, index: number) => {
    const line = chapter.nodes[nodeId].lines[index];
    void speak([{ text: line.en, voice: VOICE_OF[line.who] }]);
  };

  function begin(chapter: Chapter) {
    startedAt.current = Date.now();
    setDead(false);
    setRun(newRun(chapter));
    setPicked([]);
    setWrongPick(null);
    say(chapter, chapter.start, 0);
  }

  function record(r: Run, note: string) {
    recordAttempt({
      activityId: `story-ch${r.chapter.number}`, kind: "review", skill: "vocabulary", level: r.chapter.level,
      score: r.tries.length ? r.tries.filter((x) => x.success).length / r.tries.length : 0.5,
      durationSeconds: (new Date().getTime() - startedAt.current) / 1000, source: "auto-graded", note,
      encounteredVocab: [...new Set(r.met)], retrievals: r.tries, units: r.tries.length, skipSkillUpdate: true,
    });
  }

  function enter(r: Run, nodeId: string) {
    const node = r.chapter.nodes[nodeId];
    setPicked([]);
    setTranslate(false);
    setWrongPick(null);
    const next = { ...r, node: nodeId, line: 0 };
    setRun(next);
    say(r.chapter, nodeId, 0);
    if (node.ending) {
      record({ ...next, met: [...next.met, ...(node.words ?? [])] }, `ending:${node.ending.id}`);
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
    const current = [...CHAPTERS].reverse().find(unlocked) ?? CHAPTERS[0];
    return (
      <div className="overflow-hidden rounded-3xl bg-night text-white">
        <SceneArt place={current.place} speaker="phone" label={current.title} />
        <div className="grid gap-3 p-5 text-center">
          <p className="text-xs uppercase tracking-widest text-sun">{L(`${current.number}-bob`, `Chapter ${current.number}`)}</p>
          <h1 className="text-3xl font-extrabold">{current.title}</h1>
          <p className="text-[#b9c2dc]">{current.blurb[lang]}</p>
          <Button className="min-h-16 text-xl" onClick={() => begin(current)}>▶ {L("Boshlash", "Start")}</Button>
          <p className="text-sm text-[#b9c2dc]">🔊 {L("ovozni yoqing · har tanlov hikoyani o'zgartiradi", "turn sound on · every choice changes the story")}</p>
          <ul className="grid gap-2 text-left">
            {CHAPTERS.map((c) => (
              <li key={c.number}>
                <button type="button" disabled={!unlocked(c)} onClick={() => begin(c)} className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-white/20 px-4 disabled:opacity-40">
                  <span>{unlocked(c) ? "📖" : "🔒"} {c.number}. {c.title} <span className="text-xs text-[#b9c2dc]">{c.level}</span></span>
                  <span className="text-sm">🏁 {endingCount(c)}/3</span>
                </button>
              </li>
            ))}
          </ul>
          <LinkButton href="/play" variant="secondary">{L("Yoki tezkor so'z o'yini", "Or a quick word round")}</LinkButton>
        </div>
      </div>
    );
  }

  const node = run.chapter.nodes[run.node];
  const nextChapter = CHAPTERS[run.chapter.number];
  const line = node.lines[run.line];
  const more = run.line < node.lines.length - 1;
  const tiles = node.build ? seededShuffle(node.build.target.split(" "), node.build.target) : [];
  const built = picked.map((i) => tiles[i]).join(" ");
  const secret = node.hidden && !wrongPick;

  function advance() {
    const index = run!.line + 1;
    setRun({ ...run!, line: index });
    setTranslate(false);
    say(run!.chapter, run!.node, index);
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
      record(next, "out of lamps");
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
          <Button className="min-h-14" onClick={() => begin(run.chapter)}>{L("Qaytadan boshlash", "Try again")}</Button>
        </div>
      ) : (
        <div className="grid gap-3 p-4">
          <div key={`${run.node}-${run.line}`} className="pop-in rounded-2xl bg-white p-4 text-ink">
            {NAMES[line.who] && <p className="text-xs font-bold uppercase text-brand">{run.chapter.names[line.who] ?? NAMES[line.who]}</p>}
            <p className="text-xl font-semibold leading-relaxed">{secret ? "🎧 • • • • • •" : line.en}</p>
            {translate && !secret && <p className="mt-1 text-muted">{line.uz}</p>}
            <div className="mt-2 flex gap-2">
              <button type="button" className="min-h-11 rounded-xl border border-line px-3 text-sm font-semibold text-brand" onClick={() => say(run.chapter, run.node, run.line)}>🔊 {L("Yana", "Again")}</button>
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
              <p className="text-sm uppercase tracking-widest text-sun">{L("Yakun", "Ending")} {endingCount(run.chapter)}/3</p>
              <p className="text-2xl font-extrabold">{node.ending.title[lang]}</p>
              {nextChapter && <Button className="min-h-16 text-lg" onClick={() => begin(nextChapter)}>▶ {L("Keyingi bob", "Next chapter")}: {nextChapter.title}</Button>}
              <Button variant="secondary" onClick={() => begin(run.chapter)}>{L("Boshqacha tanlab ko'rish", "Try different choices")}</Button>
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
