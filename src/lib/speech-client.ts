"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { audioKey } from "@/content/audio-lines";
import manifest from "@/content/audio-manifest.json";
import { authHeaders } from "./supabase-client";

/* Browser Web Speech API wrappers. Everything degrades to text input; nothing here fabricates scores. */

export function ttsSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function sttSupported(): boolean {
  return getRecognitionCtor() !== null;
}

export type SttError = "unsupported" | "permission-denied" | "no-speech" | "service-unavailable" | "audio-capture" | "unknown";

const ERROR_MAP: Record<string, SttError> = {
  "not-allowed": "permission-denied",
  "service-not-allowed": "permission-denied",
  "no-speech": "no-speech",
  network: "service-unavailable",
  "audio-capture": "audio-capture",
};

export const STT_MESSAGES: Record<SttError, { uz: string; en: string }> = {
  unsupported: { uz: "Brauzeringiz ovoz tanishni qo'llamaydi. Javobingizni yozing.", en: "Your browser doesn't support speech recognition. Please type your answer." },
  "permission-denied": { uz: "Mikrofonga ruxsat berilmadi. Brauzer sozlamalarida ruxsat bering yoki yozib javob bering.", en: "Microphone permission was denied. Allow it in your browser settings, or type your answer." },
  "no-speech": { uz: "Ovoz eshitilmadi. Yana urinib ko'ring (bu sizning xatoingiz emas).", en: "No speech was heard. Please try again." },
  "service-unavailable": { uz: "Ovoz tanish xizmati hozir mavjud emas (tarmoq). Yozib javob bering.", en: "The speech service is unavailable right now (network). Please type your answer." },
  "audio-capture": { uz: "Mikrofon topilmadi.", en: "No microphone was found." },
  unknown: { uz: "Ovoz tanishda xatolik. Yozib javob bering.", en: "Speech recognition failed. Please type your answer." },
};

/** Dictation hook: returns transcript text only. No pronunciation analysis is performed. */
export function useDictation(onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<SttError | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  const start = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setError("unsupported");
      return;
    }
    setError(null);
    const rec = new Ctor();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e) => {
      const text = Array.from(e.results).map((r) => r[0].transcript).join(" ").trim();
      if (text) onText(text);
    };
    rec.onerror = (e) => setError(ERROR_MAP[e.error] ?? "unknown");
    rec.onend = () => setListening(false);
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setError("unknown");
    }
  }, [onText]);

  const stop = useCallback(() => {
    recRef.current?.stop();
    setListening(false);
  }, []);

  useEffect(() => () => recRef.current?.stop(), []);
  return { listening, error, start, stop, supported: typeof window !== "undefined" && sttSupported() };
}

export type VoiceGender = "female" | "male";

// "male" needs a word boundary, otherwise it also matches "female"
const GENDER_HINTS: Record<VoiceGender, RegExp> = {
  female: /(\bfemale\b|aria|jenny|emma|ava|sonia|libby|samantha|karen|zira|susan)/i,
  male: /(\bmale\b|\bguy\b|andrew|brian|ryan|thomas|daniel|alex|david|george|mark)/i,
};

/** Higher is more natural. Browsers expose no quality flag, so this goes by the vendors' voice names. */
export function voiceQuality(v: { name: string; lang: string }): number {
  let score = 0;
  if (/natural|neural/i.test(v.name)) score += 50;
  if (/premium|enhanced|siri/i.test(v.name)) score += 40;
  if (/google/i.test(v.name)) score += 30;
  if (/online/i.test(v.name)) score += 10;
  if (/desktop|compact|espeak|eloquence/i.test(v.name)) score -= 30;
  if (/^en[-_](US|GB)/i.test(v.lang)) score += 5;
  return score;
}

/** Best-sounding English voice, preferring the requested gender unless that costs a lot of quality. */
export function pickVoice<T extends { name: string; lang: string }>(voices: T[], gender?: VoiceGender): T | undefined {
  const ranked = voices.filter((v) => /^en/i.test(v.lang)).sort((a, b) => voiceQuality(b) - voiceQuality(a));
  const best = ranked[0];
  const match = gender && ranked.find((v) => GENDER_HINTS[gender].test(v.name));
  return match && voiceQuality(match) >= voiceQuality(best) - 20 ? match : best;
}

/** Voices arrive asynchronously in most browsers; without waiting, the first play uses the robotic default. */
function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const now = window.speechSynthesis.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => resolve(window.speechSynthesis.getVoices());
    window.speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1200);
  });
}

// ---- server neural voice (only when a speech provider is configured on the server)
let serverVoice: Promise<boolean> | null = null;
const clips = new Map<string, string>();

function serverVoiceAvailable(): Promise<boolean> {
  serverVoice ??= fetch("/api/ai/status")
    .then((r) => r.json())
    .then((d: { speechServer?: boolean }) => d.speechServer === true)
    .catch(() => false);
  return serverVoice;
}

async function serverClip(text: string, voice: VoiceGender): Promise<string | null> {
  const key = `${voice}:${text}`;
  const cached = clips.get(key);
  if (cached) return cached;
  try {
    const r = await fetch("/api/speech/synthesize", {
      method: "POST",
      headers: { "content-type": "application/json", ...(await authHeaders()) },
      body: JSON.stringify({ text: text.slice(0, 800), voice }),
    });
    if (!r.ok) return null;
    const url = URL.createObjectURL(await r.blob());
    clips.set(key, url);
    return url;
  } catch {
    return null;
  }
}

/** Pre-generated neural recording of a fixed sentence, if there is one. */
export function recordedClip(text: string, voice: VoiceGender = "female"): string | null {
  const file = (manifest as Record<string, string>)[audioKey(voice, text)];
  return file ? `/audio/${file}` : null;
}

/** Speak lines in sequence: bundled recording first, then the server voice if configured, then the browser. */
export function useSpeaker() {
  const [speaking, setSpeaking] = useState(false);
  const run = useRef(0);
  const player = useRef<HTMLAudioElement | null>(null);

  const stopAudio = useCallback(() => {
    run.current += 1;
    player.current?.pause();
    player.current = null;
    if (ttsSupported()) window.speechSynthesis.cancel();
  }, []);

  const cancel = useCallback(() => {
    stopAudio();
    setSpeaking(false);
  }, [stopAudio]);

  const speak = useCallback(
    async (lines: { text: string; voice?: VoiceGender; rate?: number }[]) => {
      stopAudio();
      const mine = run.current;
      setSpeaking(true);
      for (const line of lines) {
        if (run.current !== mine) return true;
        // very slow synthetic speech is what sounds most robotic
        const rate = Math.max(0.75, line.rate ?? 1);
        const url = recordedClip(line.text, line.voice) ?? ((await serverVoiceAvailable()) ? await serverClip(line.text, line.voice ?? "female") : null);
        if (run.current !== mine) return true;
        if (url) {
          const audio = new Audio(url);
          audio.playbackRate = rate;
          player.current = audio;
          const played = await new Promise<boolean>((resolve) => {
            audio.onended = () => resolve(true);
            audio.onpause = () => resolve(true);
            audio.onerror = () => resolve(false);
            audio.play().catch(() => resolve(false));
          });
          if (played) continue;
        }
        if (!ttsSupported()) continue;
        const voices = await loadVoices();
        await new Promise<void>((resolve) => {
          const u = new SpeechSynthesisUtterance(line.text);
          u.lang = "en-US";
          u.rate = rate;
          const v = pickVoice(voices, line.voice);
          if (v) {
            u.voice = v;
            u.lang = v.lang;
          }
          // Safety net: some browsers never fire onend (no voices installed, headless mode).
          const guard = setTimeout(resolve, line.text.split(/\s+/).length * 700 + 2500);
          const done = () => {
            clearTimeout(guard);
            resolve();
          };
          u.onend = done;
          u.onerror = done;
          window.speechSynthesis.speak(u);
        });
      }
      if (run.current === mine) setSpeaking(false);
      return true;
    },
    [stopAudio],
  );

  useEffect(() => stopAudio, [stopAudio]);
  // recordings only need an <audio> element, so playback works even without browser speech synthesis
  return { speaking, speak, cancel, supported: typeof window !== "undefined" };
}
