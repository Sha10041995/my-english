"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Bar, Button, LinkButton } from "@/components/ui";
import { DAY_1, NOTE, NUMBERS, THINGS, type Speaker, type Step, type ThingId } from "@/content/signal/day1";
import { playCue } from "@/lib/games/sound";
import { useSpeaker } from "@/lib/speech-client";
import { seededShuffle } from "@/lib/vocabulary/selection";
import { Scene3D } from "./Scene3D";

const SAVE_KEY = "linguaquest:signal:v1";
const VOICE: Record<Speaker, "female" | "male"> = { bee: "female", woman: "female", man: "male" };
const NAMES: Record<Speaker, string> = { bee: "🐝 Bee", woman: "Café owner", man: "Stranger" };

interface Save {
  step: number;
  name: string;
  lamps: number;
  /** first-try result per word since the last checkpoint */
  tries: Record<string, boolean>;
  met: string[];
  minutes: number;
}

const fresh = (): Save => ({ step: 0, name: "", lamps: 0, tries: {}, met: [], minutes: 0 });

function load(): Save {
  try {
    const v = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as Partial<Save> | null;
    if (v && typeof v.step === "number" && v.step >= 0 && v.step < DAY_1.length) return { ...fresh(), ...v };
  } catch {
    // unreadable save: start over
  }
  return fresh();
}

export function DayView() {
  const { lang, recordAttempt } = useApp();
  const L = (uz: string, en: string) => (lang === "uz" ? uz : en);
  const [save, setSave] = useState<Save | null>(null);
  const [playing, setPlaying] = useState(false);
  const checkpoint = useRef(0);
  const { speak, speaking, cancel } = useSpeaker();

  useEffect(() => setSave(load()), []);
  useEffect(() => {
    if (!save) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
      // progress stays in memory only
    }
  }, [save]);

  if (!save) return null;
  const step = DAY_1[save.step];
  const voice = (text: string, who: Speaker = "bee") => void speak([{ text, voice: VOICE[who] }]);

  function begin(from: Save) {
    checkpoint.current = Date.now();
    setSave(from);
    setPlaying(true);
    const s = DAY_1[from.step];
    if (s.kind === "talk") voice(s.en, s.who);
  }

  /** Save learning evidence at rest points and at the end. */
  function flush(s: Save): Save {
    const ids = Object.keys(s.tries);
    const seconds = (new Date().getTime() - checkpoint.current) / 1000;
    checkpoint.current = new Date().getTime();
    if (ids.length || s.met.length) {
      recordAttempt({
        activityId: "signal-day1", kind: "review", skill: "vocabulary", level: "A0",
        score: ids.length ? ids.filter((i) => s.tries[i]).length / ids.length : 0.5,
        durationSeconds: seconds, source: "auto-graded", note: `signal day 1, step ${s.step}`,
        encounteredVocab: s.met, units: ids.length, skipSkillUpdate: true,
        retrievals: ids.map((itemId) => ({ itemId, mode: "recognition" as const, success: s.tries[itemId] })),
      });
    }
    return { ...s, tries: {}, met: [], minutes: s.minutes + seconds / 60 };
  }

  function next(patch: Partial<Save> = {}) {
    const index = Math.min(save!.step + 1, DAY_1.length - 1);
    let s: Save = { ...save!, ...patch, step: index };
    const n = DAY_1[index];
    if (n.kind === "rest" || n.kind === "end") s = flush(s);
    setSave(s);
    cancel();
    if (n.kind === "talk") voice(n.en, n.who);
    if (n.kind === "end") playCue("win");
  }

  if (!playing) {
    return (
      <div className="overflow-hidden rounded-3xl bg-night text-white">
        <Scene3D scene="room" talking={false} label="Your room in Lumen City" onPick={() => {}} />
        <div className="grid gap-3 p-5 text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-sun">SIGNAL · {L("30 kun", "30 days")}</p>
          <h1 className="text-3xl font-extrabold">{L("1-kun: Uyg'onish", "Day 1: Waking up")}</h1>
          <p className="text-[#b9c2dc]">{L("Notanish shahar. Xotirangiz yo'q. Hamma faqat inglizcha gapiradi. Soat sanayapti.", "A strange city. No memory. Everyone speaks only English. A clock is counting.")}</p>
          <Button className="min-h-16 text-xl" onClick={() => begin(save)}>▶ {save.step > 0 ? L("Davom etish", "Continue") : L("Uyg'onish", "Wake up")}</Button>
          {save.step > 0 && <Button variant="secondary" onClick={() => begin(fresh())}>{L("1-kunni boshidan", "Restart day 1")}</Button>}
          <p className="text-sm text-[#b9c2dc]">🔊 {L("Ovozni yoqing. Istalgan joyda to'xtasangiz bo'ladi — o'sha yerdan davom etadi.", "Turn sound on. Stop any time — you will continue from the same place.")}</p>
          <LinkButton href="/story" variant="ghost" className="underline">{L("Qisqa hikoyalar", "Short stories")}</LinkButton>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl bg-night text-white">
      <div className="flex items-center gap-3 px-4 py-2">
        <span className="whitespace-nowrap text-sm">⏳ {L("1-kun / 30", "Day 1 / 30")}</span>
        <div className="flex-1"><Bar value={save.step / (DAY_1.length - 1)} label={L("Kun davomi", "Day progress")} tone="sun" /></div>
        <button type="button" className="min-h-11 text-sm underline" onClick={() => { cancel(); setSave(flush(save)); setPlaying(false); }}>{L("Chiqish", "Exit")}</button>
      </div>
      <StepPlayer key={save.step} step={step} save={save} lang={lang} speaking={speaking} voice={voice} next={next} />
    </div>
  );
}

function StepPlayer({ step, save, lang, speaking, voice, next }: {
  step: Step;
  save: Save;
  lang: "uz" | "en";
  speaking: boolean;
  voice: (text: string, who?: Speaker) => void;
  next: (patch?: Partial<Save>) => void;
}) {
  const L = (uz: string, en: string) => (lang === "uz" ? uz : en);
  const [help, setHelp] = useState(false);
  const [seen, setSeen] = useState<ThingId[]>([]);
  const [word, setWord] = useState<ThingId | null>(null);
  const [round, setRound] = useState(0);
  const [tries, setTries] = useState<Record<string, boolean>>(save.tries);
  const [wrong, setWrong] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const [count, setCount] = useState(0);
  const [entry, setEntry] = useState<number[]>([]);
  const [coins, setCoins] = useState(0);
  const [text, setText] = useState("");
  const [reply, setReply] = useState<{ reply: string; uz: string } | null>(null);
  const [opened, setOpened] = useState(false);

  const target = step.kind === "find" ? step.targets[round] : null;

  // each new question is read aloud
  useEffect(() => {
    if (step.kind === "find") voice(`The ${THINGS[step.targets[round]].en}.`);
    // `voice` is recreated on every render; only a new question should replay
  }, [step, round]); // eslint-disable-line react-hooks/exhaustive-deps

  function tapThing(id: ThingId) {
    if (step.kind === "explore") {
      if (!step.ids.includes(id)) return;
      setWord(id);
      voice(`The ${THINGS[id].en}.`);
      if (!seen.includes(id)) setSeen([...seen, id]);
    } else if (step.kind === "find" && target) {
      const ok = id === target;
      const word = THINGS[target].word;
      const updated = word in tries ? tries : { ...tries, [word]: ok };
      setTries(updated);
      if (!ok) {
        playCue("soft");
        setWrong(true);
        voice(`The ${THINGS[target].en}.`);
        return;
      }
      playCue("good");
      setWrong(false);
      if (round + 1 < step.targets.length) setRound(round + 1);
      else next({ tries: updated });
    }
  }

  const said = (textLine: string) => (
    <button type="button" onClick={() => voice(textLine)} className="min-h-11 rounded-xl border border-white/30 px-3 text-sm">🔊 {L("Yana eshitish", "Hear again")}</button>
  );
  const big = (label: string, onClick: () => void, disabled = false) => (
    <Button className="min-h-14 text-lg" onClick={onClick} disabled={disabled}>{label}</Button>
  );
  const thingButtons = (ids: ThingId[]) => (
    <div className="flex flex-wrap justify-center gap-2">
      {ids.map((id) => (
        <button key={id} type="button" aria-label={THINGS[id].en} onClick={() => tapThing(id)} className={`min-h-12 min-w-12 rounded-xl border text-2xl ${seen.includes(id) ? "border-leaf bg-white/15" : "border-white/25"}`}>{THINGS[id].icon}</button>
      ))}
    </div>
  );

  let body: React.ReactNode = null;

  if (step.kind === "talk") {
    body = (
      <>
        <div className="pop-in rounded-2xl bg-white p-4 text-ink">
          <p className="text-xs font-bold uppercase text-brand">{NAMES[step.who]}</p>
          <p className="text-2xl font-semibold">{step.en}</p>
          {help && <p className="mt-1 text-muted">{step.uz}</p>}
          <div className="mt-2 flex gap-2">
            <button type="button" className="min-h-11 rounded-xl border border-line px-3 text-sm font-semibold text-brand" onClick={() => voice(step.en, step.who)}>🔊 {L("Yana", "Again")}</button>
            <button type="button" className="min-h-11 rounded-xl border border-line px-3 text-sm" onClick={() => setHelp((h) => !h)}>{L("Tarjima", "Translation")}</button>
          </div>
        </div>
        {big(`▶ ${L("Davom", "Next")}`, () => next())}
      </>
    );
  } else if (step.kind === "name") {
    const clean = text.trim().slice(0, 20);
    body = (
      <>
        <label htmlFor="who" className="text-xl font-bold">My name is …</label>
        <input id="who" value={text} maxLength={20} onChange={(e) => setText(e.target.value)} placeholder={L("Ismingiz", "Your name")} className="rounded-xl border-2 border-white/30 bg-white p-3 text-xl text-ink" />
        {big(L("Aytish", "Say it"), () => { voice(`Nice to meet you, ${clean}.`); next({ name: clean }); }, !clean)}
      </>
    );
  } else if (step.kind === "explore") {
    const all = step.ids.every((id) => seen.includes(id));
    body = (
      <>
        <p className="font-bold text-sun">{step.ask[lang]} ({seen.length}/{step.ids.length})</p>
        <p aria-live="polite" className="min-h-12 text-center text-3xl font-extrabold">{word ? <>The {THINGS[word].en}. <span className="text-base font-normal text-[#b9c2dc]">{help && THINGS[word].uz}</span></> : "👆"}</p>
        {thingButtons(step.ids)}
        {word && <button type="button" className="text-sm underline" onClick={() => setHelp((h) => !h)}>{L("Tarjima", "Translation")}</button>}
        {big(`▶ ${L("Davom", "Next")}`, () => next({ met: [...new Set([...save.met, ...step.ids.map((id) => THINGS[id].word)])] }), !all)}
      </>
    );
  } else if (step.kind === "find") {
    body = (
      <>
        <p className="font-bold text-sun">{step.ask[lang]} ({round + 1}/{step.targets.length})</p>
        <div className="flex justify-center">{said(`The ${THINGS[target!].en}.`)}</div>
        {wrong && <p role="status" className="rounded-xl bg-berry-soft p-2 text-center text-ink">{L("Yana tinglang", "Listen again")}: <strong>{THINGS[target!].en}</strong> {THINGS[target!].icon}</p>}
        {thingButtons(seededShuffle([...new Set(step.targets)], String(round)))}
      </>
    );
  } else if (step.kind === "build") {
    const tiles = seededShuffle(step.target.split(" "), step.target);
    const tap = (i: number) => {
      const now = [...picked, i];
      setPicked(now);
      if (now.length < tiles.length) return;
      if (now.map((x) => tiles[x]).join(" ") === step.target) {
        playCue("good");
        voice(step.target);
        setOpened(true);
      } else {
        playCue("soft");
        setWrong(true);
        setTimeout(() => setPicked([]), 700);
      }
    };
    body = (
      <>
        <p className="font-bold text-sun">{step.ask[lang]}</p>
        <p className="text-sm text-[#b9c2dc]">{step.uz}</p>
        <p aria-live="polite" className="min-h-14 rounded-xl border-2 border-dashed border-white/30 p-3 text-xl">{picked.map((i) => tiles[i]).join(" ") || "…"}</p>
        {wrong && !opened && <p className="text-sm">{L("Namuna", "Model")}: {step.target}</p>}
        {opened ? big(`▶ ${L("Davom", "Next")}`, () => next()) : (
          <div className="flex flex-wrap gap-2">
            {tiles.map((w, i) => !picked.includes(i) && <button key={i} type="button" onClick={() => tap(i)} className="min-h-12 rounded-xl bg-white px-4 text-lg font-bold text-ink">{w}</button>)}
          </div>
        )}
      </>
    );
  } else if (step.kind === "count") {
    body = (
      <>
        <p className="font-bold text-sun">{step.ask[lang]}</p>
        <p aria-live="polite" className="text-center text-4xl font-extrabold">{count ? `${count} · ${NUMBERS[count - 1]}` : "…"}</p>
        <div className="grid grid-cols-5 gap-2">
          {NUMBERS.map((n, i) => (
            <button key={n} type="button" aria-label={`lamp ${i + 1}`} disabled={i !== count} onClick={() => { setCount(i + 1); playCue("good", i); voice(`${n}.`); }} className={`min-h-14 rounded-xl border text-2xl ${i < count ? "border-sun bg-sun/30" : "border-white/25"}`}>{i < count ? "💡" : i === count ? "🔘" : "⚫"}</button>
          ))}
        </div>
        {big(`▶ ${L("Davom", "Next")}`, () => next(), count < NUMBERS.length)}
      </>
    );
  } else if (step.kind === "code") {
    const spoken = `${step.digits.map((d) => NUMBERS[d - 1]).join(", ")}.`;
    const press = (d: number) => {
      const now = [...entry, d];
      setEntry(now);
      if (now.length < step.digits.length) return;
      if (now.every((x, i) => x === step.digits[i])) {
        playCue("win");
        setOpened(true);
      } else {
        playCue("soft");
        setWrong(true);
        setTimeout(() => setEntry([]), 700);
        voice(spoken);
      }
    };
    body = (
      <>
        <p className="font-bold text-sun">{step.ask[lang]}</p>
        <div className="flex justify-center"><button type="button" onClick={() => voice(spoken)} className="min-h-14 rounded-xl border-2 border-sun px-5 text-lg">🔊 {L("Kodni eshitish", "Hear the code")}</button></div>
        <p aria-live="polite" className="text-center font-mono text-3xl">{step.digits.map((_, i) => entry[i] ?? "_").join(" ")}</p>
        {wrong && !opened && <p className="text-center text-sm">{L("Yozuvda", "Written")}: {spoken}</p>}
        {opened ? big(`🔓 ${L("Ochildi — davom", "Unlocked — next")}`, () => next()) : (
          <div className="grid grid-cols-5 gap-2">
            {NUMBERS.map((_, i) => <button key={i} type="button" onClick={() => press(i + 1)} className="min-h-14 rounded-xl bg-white text-xl font-bold text-ink">{i + 1}</button>)}
          </div>
        )}
      </>
    );
  } else if (step.kind === "shop") {
    const price = `${NUMBERS[step.price - 1]} ${step.price === 1 ? "dollar" : "dollars"}`;
    const line = `The ${THINGS[step.thing].en} is ${price}.`;
    body = (
      <>
        <p className="font-bold text-sun">{step.ask[lang]}</p>
        <div className="flex justify-center"><button type="button" onClick={() => voice(line, "woman")} className="min-h-14 rounded-xl border-2 border-sun px-5 text-lg">🔊 {THINGS[step.thing].icon} {L("Narxni eshitish", "Hear the price")}</button></div>
        <p aria-live="polite" className="text-center text-4xl font-extrabold">${coins}</p>
        {wrong && !opened && <p className="text-center text-sm">{line}</p>}
        {opened ? big(`▶ ${L("Davom", "Next")}`, () => next()) : (
          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={() => { setCoins(coins + 1); playCue("good"); }} className="min-h-14 rounded-xl bg-sun text-xl font-bold text-ink">🪙 +$1</button>
            <button type="button" onClick={() => setCoins(0)} className="min-h-14 rounded-xl border border-white/30">↺</button>
            <Button className="min-h-14" onClick={() => { if (coins === step.price) { playCue("win"); setOpened(true); voice("Thank you.", "woman"); } else { playCue("soft"); setWrong(true); setCoins(0); voice(line, "woman"); } }}>{L("To'lash", "Pay")}</Button>
          </div>
        )}
      </>
    );
  } else if (step.kind === "choice") {
    body = reply ? (
      <>
        <div className="pop-in rounded-2xl bg-white p-4 text-ink">
          <p className="text-xs font-bold uppercase text-brand">{NAMES.man}</p>
          <p className="text-2xl font-semibold">{reply.reply}</p>
          {help && <p className="text-muted">{reply.uz}</p>}
          <button type="button" className="mt-2 min-h-11 text-sm underline" onClick={() => setHelp((h) => !h)}>{L("Tarjima", "Translation")}</button>
        </div>
        {big(`▶ ${L("Davom", "Next")}`, () => next())}
      </>
    ) : (
      <>
        <p className="font-bold text-sun">{step.ask[lang]}</p>
        {step.options.map((o) => <button key={o.label} type="button" onClick={() => { setReply(o); voice(o.reply, "man"); }} className="min-h-14 rounded-xl border-2 border-white/25 bg-white/10 px-4 text-lg font-semibold">{o.label}</button>)}
      </>
    );
  } else if (step.kind === "write") {
    const ok = text.trim().toLowerCase().startsWith("i want ") && text.trim().split(/\s+/).length >= 3;
    body = (
      <>
        <label htmlFor="diary" className="font-bold text-sun">{step.ask[lang]}</label>
        <input id="diary" value={text} maxLength={80} placeholder={`${step.starter}…`} onChange={(e) => setText(e.target.value)} className="rounded-xl border-2 border-white/30 bg-white p-3 text-xl text-ink" />
        <p className="text-sm text-[#b9c2dc]">{L("“I want” bilan boshlang, masalan: I want coffee.", "Start with “I want”, e.g. I want coffee.")}</p>
        {big(L("Yozdim", "Done"), () => { voice(text.trim()); next(); }, !ok)}
        <button type="button" className="text-sm underline" onClick={() => next()}>{L("O'tkazib yuborish", "Skip")}</button>
      </>
    );
  } else if (step.kind === "rest") {
    body = (
      <>
        <p className="text-center text-5xl" aria-hidden="true">☕</p>
        <p className="text-center text-xl font-bold">{L("Nafas oling. Progress saqlandi.", "Take a breath. Your progress is saved.")}</p>
        <p className="text-center text-sm text-[#b9c2dc]">{L(`${Math.max(1, Math.round(save.minutes))} daqiqa mashq qildingiz.`, `${Math.max(1, Math.round(save.minutes))} minute(s) of practice so far.`)}</p>
        {big(`▶ ${L("Davom etaman", "Keep going")}`, () => next())}
      </>
    );
  } else {
    body = opened ? (
      <>
        <div className="pop-in rounded-sm bg-[#fff8e7] p-6 text-center text-ink shadow-xl">
          <p className="text-3xl font-bold italic">{NOTE.en}</p>
          <p className="mt-2 text-sm text-muted">{NOTE.uz}</p>
          <p className="mt-4 text-sm">{save.name ? `${save.name}, ` : ""}{NOTE.sign}</p>
        </div>
        <p className="text-center font-bold text-sun">{L("1-kun tugadi. Bee buni o'qiganingizni biladimi?", "Day 1 is over. Does Bee know you read this?")}</p>
        <p className="text-center text-sm text-[#b9c2dc]">{L("2-kun hali yozilmoqda.", "Day 2 is still being written.")}</p>
        <LinkButton href="/vocabulary">{L("Bugungi so'zlar bog'i", "Today's word garden")}</LinkButton>
      </>
    ) : (
      <>
        <p className="text-center text-lg">{L("Yostiq ostida nimadir shitirladi…", "Something rustles under the pillow…")}</p>
        {big(`📄 ${L("Olish", "Take it")}`, () => { setOpened(true); voice(NOTE.en, "man"); })}
      </>
    );
  }

  return (
    <>
      <Scene3D scene={step.scene} talking={speaking} label={`3D scene: ${step.scene}`} onPick={tapThing} />
      <div className="grid gap-3 p-4">{body}</div>
    </>
  );
}
