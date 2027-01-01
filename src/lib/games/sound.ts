"use client";

/** Tiny synthesized cues (no audio files). The mute choice is a per-device convenience. */
const KEY = "linguaquest:muted";
let ctx: AudioContext | null = null;

export function isMuted(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setMuted(m: boolean) {
  try {
    localStorage.setItem(KEY, m ? "1" : "0");
  } catch {
    // storage blocked: the choice just won't be remembered
  }
}

export function playCue(cue: "good" | "soft" | "win", combo = 0) {
  if (typeof window === "undefined" || typeof AudioContext === "undefined" || isMuted()) return;
  try {
    ctx ??= new AudioContext();
    // a longer combo climbs in pitch
    const notes = cue === "good" ? [523 + Math.min(combo, 8) * 40, 784 + Math.min(combo, 8) * 40] : cue === "win" ? [523, 659, 784, 1047] : [330];
    notes.forEach((f, i) => {
      const osc = ctx!.createOscillator();
      const gain = ctx!.createGain();
      const t = ctx!.currentTime + i * 0.09;
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain).connect(ctx!.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  } catch {
    // audio is decoration; never block the game
  }
}
