import { describe, expect, it } from "vitest";
import { PATTERNS, STORY } from "@/content/games";
import { VOCABULARY, VOCAB_BY_ID } from "@/content/vocabulary";
import { blankExample, buildRound, checkBuild, checkOwn } from "@/lib/games/round";
import { createInitialState } from "@/lib/learning-engine/state";
import { recordRetrieval } from "@/lib/vocabulary/srs";

const now = new Date("2026-05-01T10:00:00Z");

describe("game content", () => {
  it("every vocabulary example can be turned into a gap", () => {
    for (const v of VOCABULARY) {
      const b = blankExample(v);
      expect(b, v.id).not.toBeNull();
      expect(b!.before + b!.answer + b!.after).toBe(v.example);
    }
  });
  it("patterns have distinct right and wrong sentences and an insight in both languages", () => {
    expect(new Set(PATTERNS.map((p) => p.id)).size).toBe(PATTERNS.length);
    for (const p of PATTERNS) {
      expect(p.pairs.length, p.id).toBeGreaterThanOrEqual(3);
      expect(Boolean(p.insight.en && p.insight.uz)).toBe(true);
      for (const x of p.pairs) expect(x.good).not.toBe(x.bad);
    }
    expect(STORY.length).toBeGreaterThan(0);
  });
});

describe("round builder", () => {
  it("gives a brand-new learner meet cards first, grammar play, and the insight last", () => {
    const steps = buildRound(createInitialState(now), now);
    const kinds = steps.map((s) => s.kind);
    expect(kinds[0]).toBe("meet");
    expect(kinds.at(-1)).toBe("insight");
    expect(kinds.filter((k) => k === "pair")).toHaveLength(3);
    // nothing asks a total beginner to write or build yet
    expect(kinds).not.toContain("own");
    expect(kinds).not.toContain("build");
    for (const s of steps) if (s.kind === "gap") expect(new Set(s.options).size).toBe(s.options.length);
  });
  it("climbs the ladder: a recalled word is asked for in the learner's own sentence", () => {
    const s = createInitialState(now);
    let v = recordRetrieval(undefined, "afford", { mode: "assisted", success: true, contextId: "a" }, new Date("2026-04-01T10:00:00Z"));
    v = recordRetrieval(v, "afford", { mode: "assisted", success: true, contextId: "a" }, new Date("2026-04-02T10:00:00Z"));
    const steps = buildRound({ ...s, vocab: { afford: v } }, now);
    expect(steps.some((x) => x.kind === "own" && x.item.id === "afford")).toBe(true);
  });
  it("is never empty even when the new-word budget is used up", () => {
    const s = createInitialState(now);
    const vocab = Object.fromEntries(VOCABULARY.slice(0, 20).map((w) => [w.id, recordRetrieval(undefined, w.id, { mode: "recognition", success: true, contextId: "a" }, now)]));
    const steps = buildRound({ ...s, vocab }, now);
    expect(steps.some((x) => x.kind === "gap" || x.kind === "build")).toBe(true);
    expect(steps.some((x) => x.kind === "meet")).toBe(false);
  });
});

describe("grading", () => {
  const item = VOCAB_BY_ID.afford;
  it("accepts only the exact sentence order", () => {
    expect(checkBuild(["I", "like", "tea."], "I like tea.")).toBe(true);
    expect(checkBuild(["like", "I", "tea."], "I like tea.")).toBe(false);
  });
  it("needs the word, a real sentence and no copying", () => {
    expect(checkOwn("I can't afford a car.", item)).toBe(true);
    expect(checkOwn("afford", item)).toBe(false);
    expect(checkOwn("afford afford afford afford", item)).toBe(false);
    expect(checkOwn("I like my new car.", item)).toBe(false);
    expect(checkOwn(item.example, item)).toBe(false);
  });
});
