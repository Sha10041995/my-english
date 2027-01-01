// Regenerates public/audio after content changes: export the sentences, then render the new ones.
// First time only: `npm install` inside tools/tts (downloads the speech engine and, on first run, the model).
import { execSync } from "node:child_process";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
execSync("npx vitest run tests/unit/audio.test.ts", { cwd: root, stdio: "inherit", env: { ...process.env, AUDIO_EXPORT: "1" } });
execSync("node tools/tts/generate.mjs", { cwd: root, stdio: "inherit" });
