import { describe, expect, it } from "vitest";
import { ITEMS, START, STORY_NODES } from "@/content/story";
import { VOCAB_BY_ID } from "@/content/vocabulary";

const nextOf = (id: string) => [...(STORY_NODES[id].options?.map((o) => o.next) ?? []), ...(STORY_NODES[id].build ? [STORY_NODES[id].build!.next] : [])];

describe("story graph", () => {
  it("every scene is reachable and leads somewhere until an ending", () => {
    const seen = new Set([START]);
    for (const id of seen) for (const n of nextOf(id)) {
      expect(STORY_NODES[n], `${id} -> ${n}`).toBeDefined();
      seen.add(n);
    }
    expect([...seen].sort()).toEqual(Object.keys(STORY_NODES).sort());
    for (const [id, node] of Object.entries(STORY_NODES)) expect(nextOf(id).length > 0, id).toBe(!node.ending);
  });
  it("has three different endings, known words and items, and a correct option in every quiz", () => {
    expect(new Set(Object.values(STORY_NODES).flatMap((n) => n.ending?.id ?? [])).size).toBe(3);
    for (const [id, n] of Object.entries(STORY_NODES)) {
      for (const w of [...(n.words ?? []), ...(n.tests ? [n.tests] : [])]) expect(VOCAB_BY_ID[w], `${id}: ${w}`).toBeDefined();
      for (const o of n.options ?? []) if (o.item) expect(ITEMS[o.item], o.item).toBeDefined();
      if (n.options) expect(n.options.some((o) => !o.wrong), id).toBe(true);
    }
  });
});
