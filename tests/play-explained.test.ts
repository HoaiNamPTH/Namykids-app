import { expect, it } from "vitest";
import { ALL_GAMES, EXPLAINED_GAMES } from "../src/play/catalog";

// Nam 01/12/2026: the written explanation only in games where the words add something.
it("only names real games in the explained list", () => {
  const ids = new Set(ALL_GAMES.map((g) => g.id));
  expect([...EXPLAINED_GAMES].filter((id) => !ids.has(id))).toEqual([]);
});
