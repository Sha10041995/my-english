import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { audioKey, audioLines } from "@/content/audio-lines";
import manifest from "@/content/audio-manifest.json";

const root = path.resolve(__dirname, "../..");

describe("pre-generated audio", () => {
  // `AUDIO_EXPORT=1 npm test` writes the list the generator reads
  if (process.env.AUDIO_EXPORT) it("exports lines", () => writeFileSync(path.join(root, "tools/tts/lines.json"), JSON.stringify(audioLines(), null, 1)));

  it("has a file for every fixed sentence (run `npm run audio` after editing content)", () => {
    const files = manifest as Record<string, string>;
    const missing = audioLines().filter((l) => {
      const f = files[audioKey(l.voice, l.text)];
      return !f || !existsSync(path.join(root, "public/audio", f));
    });
    if (!process.env.AUDIO_EXPORT) expect(missing.map((l) => l.text)).toEqual([]);
  });
});
