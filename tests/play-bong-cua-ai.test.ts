import { expect, it } from "vitest";
import { WORLD_CONTENT } from "../src/play/content/world";
import { seeded } from "../src/play/engine/random";
import type { ChooseRound } from "../src/play/engine/types";

// Nam 04/12/2026: "Bóng của ai?" shows a dark outline; the child picks whose it is.
const game = WORLD_CONTENT["bong-cua-ai"];
const rounds = (level: 0 | 1 | 2, s: number) => (game?.rounds(level, seeded(s)) ?? []) as ChooseRound[];
const ANIMALS = ["cat", "dog", "pig", "cow", "duck", "rooster", "chick", "frog", "bee"];

it("shows the shadow of the answer, with 2, 3 and 4 pictures by level", () => {
  for (const level of [0, 1, 2] as const) for (let s = 1; s < 60; s++) for (const r of rounds(level, s)) {
    expect(r.scene).toEqual({ item: r.answers[0], shadow: true });
    expect(r.cards).toHaveLength([2, 3, 4][level]);
    expect(r.cards.map((c) => c.id)).toContain(r.answers[0]);
    expect(new Set(r.cards.map((c) => c.id)).size).toBe(r.cards.length);
  }
});

it("makes Dễ easy (another kind of thing) and Khó close (the same kind)", () => {
  for (let s = 1; s < 60; s++) {
    for (const r of rounds(0, s)) {
      const isAnimal = ANIMALS.includes(r.answers[0] ?? "");
      const other = r.cards.find((c) => c.id !== r.answers[0]);
      if (isAnimal) expect(ANIMALS.includes(other?.id ?? "")).toBe(false);
    }
    for (const r of rounds(2, s)) {
      if (ANIMALS.includes(r.answers[0] ?? "")) expect(r.cards.every((c) => ANIMALS.includes(c.id))).toBe(true);
    }
  }
});
