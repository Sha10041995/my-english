import { LISTENING, READING, SPEAKING } from "./activities";
import { PATTERNS } from "./games";
import { PLACEMENT_BANK } from "./placement";
import { CHAPTERS, VOICE_OF } from "./story";
import { VOCABULARY } from "./vocabulary";

export interface AudioLine {
  voice: "female" | "male";
  text: string;
}

/** Fixed replies of the demo tutor, spoken like any other content. */
const TUTOR_LINES = ["Thank you. I'd like to hear more.", "Thanks for sharing that. I understand your main idea.", "Can you tell me a little more? Try adding a reason with \"because\"."];

/** Every fixed sentence the app can read aloud. Learner-specific AI replies are not here by nature. */
export function audioLines(): AudioLine[] {
  const female = (text: string): AudioLine => ({ voice: "female", text });
  const lines: AudioLine[] = [
    ...CHAPTERS.flatMap((c) => Object.values(c.nodes)).flatMap((n) => [
      ...n.lines.map((l) => ({ voice: VOICE_OF[l.who], text: l.en })),
      ...(n.build ? [{ voice: "male" as const, text: n.build.target }] : []),
    ]),
    ...VOCABULARY.map((v) => female(v.example)),
    ...LISTENING.flatMap((a) => a.script.map((s) => ({ voice: a.speakers[s.speaker]?.voice ?? "female", text: s.line }))),
    ...READING.map((a) => female(a.text.replace(/\n+/g, " "))),
    ...PATTERNS.flatMap((p) => p.pairs.map((x) => female(x.good))),
    ...SPEAKING.flatMap((a) => [a.opening, ...a.followUps].map(female)),
    ...TUTOR_LINES.map(female),
    ...PLACEMENT_BANK.flatMap((p) => (p.audioText ? [female(p.audioText)] : [])),
  ];
  return [...new Map(lines.map((l) => [audioKey(l.voice, l.text), l])).values()];
}

export const audioKey = (voice: string, text: string) => `${voice}|${text}`;
