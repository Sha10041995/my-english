import { LISTENING, READING, SPEAKING } from "./activities";
import { PATTERNS } from "./games";
import { PLACEMENT_BANK } from "./placement";
import { DAY_1, NOTE, NUMBERS, THINGS } from "./signal/day1";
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
    ...signalLines(),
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

/** Everything day 1 of SIGNAL says aloud (the learner's own name and diary use the browser voice). */
function signalLines(): AudioLine[] {
  const female = (text: string): AudioLine => ({ voice: "female", text });
  const male = (text: string): AudioLine => ({ voice: "male", text });
  return [
    ...Object.values(THINGS).map((x) => female(`The ${x.en}.`)),
    ...NUMBERS.map((n) => female(`${n}.`)),
    female("Thank you."),
    male(NOTE.en),
    ...DAY_1.flatMap((s): AudioLine[] => {
      if (s.kind === "talk") return [s.who === "man" ? male(s.en) : female(s.en)];
      if (s.kind === "build") return [female(s.target)];
      if (s.kind === "code") return [female(`${s.digits.map((d) => NUMBERS[d - 1]).join(", ")}.`)];
      if (s.kind === "shop") return [female(`The ${THINGS[s.thing].en} is ${NUMBERS[s.price - 1]} ${s.price === 1 ? "dollar" : "dollars"}.`)];
      if (s.kind === "choice") return s.options.map((o) => male(o.reply));
      return [];
    }),
  ];
}

export const audioKey = (voice: string, text: string) => `${voice}|${text}`;
