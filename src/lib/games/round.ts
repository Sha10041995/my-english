/**
 * One short game round (about a minute or two), built with no choices asked from the learner.
 * Each word climbs a ladder, matching its SRS state:
 *   new → meet, then pick it in a sentence (recognition)
 *   recognised → build a sentence from tiles (assisted)
 *   recalled → say something about yourself with it (independent, at most one per round)
 * Grammar is played as "which sounds right?"; the pattern is named only afterwards.
 */
import { PATTERNS, type GrammarPattern, type PatternPair } from "@/content/games";
import { VOCABULARY } from "@/content/vocabulary";
import { levelToNumber } from "@/lib/learning-engine/levels";
import { estimateOf, type LearnerState } from "@/lib/learning-engine/state";
import { buildReviewQueue, newWordBudget, pickNewWords, seededShuffle } from "@/lib/vocabulary/selection";
import type { VocabItem } from "@/types/domain";

export const GAME_WORDS_ID = "game-words";
export const GAME_GRAMMAR_ID = "game-grammar";
const MAX_WORDS = 4;
const MAX_TILES = 9;

export type Step =
  | { kind: "meet"; item: VocabItem }
  | { kind: "gap"; item: VocabItem; before: string; after: string; answer: string; options: string[] }
  | { kind: "build"; item: VocabItem; tiles: string[]; target: string }
  | { kind: "own"; item: VocabItem; starter: string }
  | { kind: "pair"; patternId: string; pair: PatternPair; options: string[] }
  | { kind: "insight"; pattern: GrammarPattern };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Cut one form of the item out of its example sentence. Longest form first so phrases win. */
export function blankExample(item: VocabItem): { before: string; answer: string; after: string } | null {
  for (const form of [...item.forms].sort((a, b) => b.length - a.length)) {
    const m = new RegExp(`(^|[^A-Za-z'])(${escape(form)})(?![A-Za-z'])`, "i").exec(item.example);
    if (!m) continue;
    const start = m.index + m[1].length;
    return { before: item.example.slice(0, start), answer: m[2], after: item.example.slice(start + m[2].length) };
  }
  return null;
}

/** Wrong options with the same ending as the answer where possible, so the ending is not a giveaway. */
function wrongOptions(item: VocabItem, answer: string, seed: string): string[] {
  const ending = /(ing|ed|s)$/i.exec(answer)?.[1]?.toLowerCase();
  const own = new Set(item.forms.map((f) => f.toLowerCase()));
  const samePos = VOCABULARY.filter((v) => v.id !== item.id && v.pos === item.pos);
  const pool = samePos.length >= 2 ? samePos : VOCABULARY.filter((v) => v.id !== item.id);
  const out: string[] = [];
  for (const v of seededShuffle(pool, seed)) {
    const form = (ending && v.forms.find((f) => f.toLowerCase().endsWith(ending))) || v.forms[0];
    if (!own.has(form.toLowerCase()) && !out.includes(form)) out.push(form);
    if (out.length === 2) break;
  }
  const capital = /^[A-Z]/.test(answer);
  return out.map((o) => (capital ? o[0].toUpperCase() + o.slice(1) : o));
}

function gapStep(item: VocabItem, seed: string): Step | null {
  const b = blankExample(item);
  if (!b) return null;
  return { kind: "gap", item, ...b, options: seededShuffle([b.answer, ...wrongOptions(item, b.answer, seed)], seed) };
}

function buildStep(item: VocabItem, seed: string): Step | null {
  const words = item.example.split(/\s+/);
  if (words.length < 3 || words.length > MAX_TILES) return null;
  let tiles = seededShuffle(words, seed);
  if (tiles.join(" ") === item.example) tiles = [...tiles].reverse();
  return { kind: "build", item, tiles, target: item.example };
}

/** Patterns at or just above the learner's grammar level; their own mistakes come first. */
export function pickPattern(state: LearnerState, roundNo: number): GrammarPattern {
  const max = Math.max(1, Math.ceil(estimateOf(state, "grammar").theta + 0.5));
  const pool = PATTERNS.filter((p) => levelToNumber(p.level) <= max);
  const mistakes = pool.filter((p) => (state.errors[p.id] ?? 0) > 0).sort((a, b) => state.errors[b.id] - state.errors[a.id]);
  // every other round revisits a personal mistake, otherwise rotate
  if (mistakes.length && roundNo % 2 === 0) return mistakes[(roundNo / 2) % mistakes.length];
  return pool[roundNo % pool.length];
}

export function roundsPlayed(state: LearnerState): number {
  return state.attempts.filter((a) => a.activityId === GAME_WORDS_ID).length;
}

export function buildRound(state: LearnerState, now: Date): Step[] {
  const roundNo = roundsPlayed(state);
  const seed = `${roundNo}:${now.toISOString().slice(0, 10)}`;

  const all = buildReviewQueue(state, now, 8);
  // no cramming: something seen within the last hour rests unless it is actually due
  let queue = all.filter((c) => !c.early || now.getTime() - new Date(state.vocab[c.item.id].lastSeenAt).getTime() > 3_600_000).slice(0, MAX_WORDS);
  const freshCount = Math.min(MAX_WORDS - queue.length, newWordBudget(state));
  const fresh = freshCount > 0 ? pickNewWords(state, freshCount) : [];
  // never hand a player an empty round
  if (queue.length + fresh.length < 2) queue = all.slice(0, MAX_WORDS);

  const meets: Step[] = [];
  const practice: Step[] = [];
  let ownUsed = false;

  for (const item of fresh) {
    const gap = gapStep(item, seed + item.id);
    if (!gap) continue;
    meets.push({ kind: "meet", item });
    practice.push(gap);
  }
  for (const card of queue) {
    const { item } = card;
    const s = seed + item.id;
    let step: Step | null = null;
    if (card.mode === "independent" && !ownUsed) {
      ownUsed = true;
      step = { kind: "own", item, starter: item.pos.includes("linker") ? `${item.forms[0][0].toUpperCase()}${item.forms[0].slice(1)}, ` : "I " };
    } else if (card.mode !== "recognition") {
      step = buildStep(item, s);
    }
    step ??= gapStep(item, s);
    if (step) practice.push(step);
  }

  const pattern = pickPattern(state, roundNo);
  const pairs: Step[] = seededShuffle(pattern.pairs, seed)
    .slice(0, 3)
    .map((pair) => ({ kind: "pair", patternId: pattern.id, pair, options: seededShuffle([pair.good, pair.bad], seed + pair.good) }));

  // meet new words, then alternate word play with grammar so nothing feels like a drill
  const words = seededShuffle(practice, seed);
  const mixed: Step[] = [];
  for (let i = 0; i < Math.max(words.length, pairs.length); i++) {
    if (words[i]) mixed.push(words[i]);
    if (pairs[i]) mixed.push(pairs[i]);
  }
  return [...meets, ...mixed, { kind: "insight", pattern }];
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z'\s-]/g, " ").replace(/\s+/g, " ").trim();

export const checkBuild = (picked: string[], target: string) => picked.join(" ") === target;

/** A sentence of the learner's own: contains the item, long enough, not a copy of the example. */
export function checkOwn(text: string, item: VocabItem): boolean {
  const t = norm(text);
  const words = t.split(" ").filter(Boolean);
  const uses = item.forms.some((f) => ` ${t} `.includes(` ${f.toLowerCase()} `));
  return uses && words.length >= 4 && new Set(words).size >= 3 && t !== norm(item.example);
}
