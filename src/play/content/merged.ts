import type { GameContent } from "../engine/types";
import { GROUP_CONTENT } from "./groups";
import { LANGUAGE_CONTENT } from "./language";

/*
 * Nam 30/11/2026 (Gemini review): games that taught the same thing are merged. The absorbed game is
 * hidden from the lists (its id and saved progress stay), and becomes part of the game that remains.
 */
const use = (id: string): GameContent => {
  const c = LANGUAGE_CONTENT[id] ?? GROUP_CONTENT[id];
  if (!c) throw new Error(`missing content ${id}`);
  return c;
};

export const HIDDEN_BY_MERGE = ["lat-the-ca-nha", "chu-dau-cua-tranh", "xep-bang-chu"] as const;

export const MERGED_CONTENT: Record<string, GameContent> = {
  // Lật thẻ: one game with picture sets; the second round is the family set.
  "lat-the-tim-cap": { rounds: (level, rng) => [...use("lat-the-tim-cap").rounds(level, rng).slice(0, 1), ...use("lat-the-ca-nha").rounds(level, rng).slice(0, 1).map((r) => ({ ...r, short: "Lật thẻ người thân" }))] },
  // Chữ cái và tranh: Dễ and Vừa match letters with pictures; Khó drags the first letter in front of the picture.
  "chu-va-tranh": { rounds: (level, rng) => (level < 2 ? use("chu-va-tranh") : use("chu-dau-cua-tranh")).rounds(level === 2 ? 1 : level, rng) },
  // Thứ tự chữ cái: Dễ and Vừa fill the missing letter; Khó puts letters in order.
  "chu-con-thieu": { rounds: (level, rng) => (level < 2 ? use("chu-con-thieu").rounds(level, rng) : use("xep-bang-chu").rounds(level, rng).map((r) => ({ ...r, short: r.short ?? "Xếp chữ đúng thứ tự" }))) },
};
