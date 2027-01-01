import { describe, expect, it } from "vitest";
import { pickVoice } from "@/lib/speech-client";

const v = (name: string, lang = "en-US") => ({ name, lang });

describe("voice choice", () => {
  const voices = [
    v("Microsoft David Desktop - English (United States)"),
    v("Microsoft Aria Online (Natural) - English (United States)"),
    v("Microsoft Guy Online (Natural) - English (United States)"),
    v("Google русский", "ru-RU"),
  ];
  it("prefers natural voices and honours gender", () => {
    expect(pickVoice(voices)?.name).toContain("Natural");
    expect(pickVoice(voices, "male")?.name).toContain("Guy");
    expect(pickVoice(voices, "female")?.name).toContain("Aria");
  });
  it("does not take a robotic voice just to match gender", () => {
    expect(pickVoice([voices[0], voices[1]], "male")?.name).toContain("Aria");
  });
  it("never returns a non-English voice", () => {
    expect(pickVoice([voices[3]])).toBeUndefined();
  });
});
