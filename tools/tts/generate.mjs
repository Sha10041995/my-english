/**
 * Renders tools/tts/lines.json to public/audio/*.mp3 with Kokoro-82M (Apache-2.0), fully on this machine.
 * Existing files are kept, so only new or changed sentences are rendered.
 */
import { Mp3Encoder } from "@breezystack/lamejs";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { KokoroTTS } from "kokoro-js";

const root = path.resolve(import.meta.dirname, "../..");
const out = path.join(root, "public/audio");
const VOICES = { female: "af_heart", male: "am_michael" };
const lines = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "lines.json"), "utf8"));
fs.mkdirSync(out, { recursive: true });

let tts;
const manifest = {};
let made = 0;

function toMp3(samples, rate) {
  const enc = new Mp3Encoder(1, rate, 48);
  const pcm = Int16Array.from(samples, (x) => Math.max(-1, Math.min(1, x)) * 32767);
  return Buffer.concat([enc.encodeBuffer(pcm), enc.flush()].map((a) => Buffer.from(a)));
}

for (const [i, { voice, text }] of lines.entries()) {
  const file = createHash("sha1").update(`${VOICES[voice]}|${text}`).digest("hex").slice(0, 16) + ".mp3";
  manifest[`${voice}|${text}`] = file;
  if (fs.existsSync(path.join(out, file))) continue;
  tts ??= await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" });
  // the model has a short input limit, so long texts are rendered sentence by sentence
  const parts = [];
  let rate = 24000;
  for (const sentence of text.match(/[^.!?]+[.!?]+["”]?|[^.!?]+$/g).map((s) => s.trim()).filter(Boolean)) {
    const audio = await tts.generate(sentence, { voice: VOICES[voice] });
    rate = audio.sampling_rate;
    parts.push(audio.audio, new Float32Array(Math.round(rate * 0.15)));
  }
  const all = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((at, p) => (all.set(p, at), at + p.length), 0);
  fs.writeFileSync(path.join(out, file), toMp3(all, rate));
  if (++made % 25 === 0) console.log(`${i + 1}/${lines.length}`);
}

for (const f of fs.readdirSync(out)) if (!Object.values(manifest).includes(f)) fs.rmSync(path.join(out, f));
fs.writeFileSync(path.join(root, "src/content/audio-manifest.json"), JSON.stringify(manifest, null, 1) + "\n");
console.log(`done: ${lines.length} clips, ${made} rendered`);
