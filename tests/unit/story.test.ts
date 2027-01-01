import { describe, expect, it } from "vitest";
import { CHAPTERS, ITEMS } from "@/content/story";
import { VOCAB_BY_ID } from "@/content/vocabulary";

describe.each(CHAPTERS)("story chapter $number", ({ nodes, start }) => {
  const nextOf = (id: string) => [...(nodes[id].options?.map((o) => o.next) ?? []), ...(nodes[id].build ? [nodes[id].build!.next] : [])];

  it("has every scene reachable and leading somewhere until an ending", () => {
    const seen = new Set([start]);
    for (const id of seen) for (const n of nextOf(id)) {
      expect(nodes[n], `${id} -> ${n}`).toBeDefined();
      seen.add(n);
    }
    expect([...seen].sort()).toEqual(Object.keys(nodes).sort());
    for (const [id, node] of Object.entries(nodes)) expect(nextOf(id).length > 0, id).toBe(!node.ending);
  });
  it("has three endings, known words and items, and a correct option in every quiz", () => {
    expect(new Set(Object.values(nodes).flatMap((n) => n.ending?.id ?? [])).size).toBe(3);
    for (const [id, n] of Object.entries(nodes)) {
      for (const w of [...(n.words ?? []), ...(n.tests ? [n.tests] : [])]) expect(VOCAB_BY_ID[w], `${id}: ${w}`).toBeDefined();
      for (const o of n.options ?? []) if (o.item) expect(ITEMS[o.item], o.item).toBeDefined();
      if (n.options) expect(n.options.some((o) => !o.wrong), id).toBe(true);
    }
  });
});
