import { expect, it } from "vitest";
import { ALL_GAMES } from "../src/play/catalog";
import { GROUP_CONTENT } from "../src/play/content/groups";
import { LANGUAGE_CONTENT } from "../src/play/content/language";
import { MATH_CONTENT } from "../src/play/content/math";
import { seeded } from "../src/play/engine/random";

// Nam 01/12/2026: every "Toán và tư duy" question that has an answer to explain shows why it is right,
// with the key words (between asterisks) in red, and each play has about 4 questions.
const EXPLAINED = ["dem-so", "hinh-hoc", "nhieu-it", "gop-so", "xau-vong", "be-gom-nhom", "khac-nhom", "tren-duoi-trong"];

it("explains every answer in Toán và tư duy", () => {
  const all = { ...LANGUAGE_CONTENT, ...GROUP_CONTENT, ...MATH_CONTENT };
  for (const id of EXPLAINED) {
    expect(ALL_GAMES.find((g) => g.id === id)?.area).toBe("so-hoc");
    for (const level of [0, 1, 2] as const) for (let s = 1; s <= 40; s++) {
      const rounds = all[id]?.rounds(level, seeded(s * 7 + level)) ?? [];
      expect(rounds.length, id).toBe(4);
      for (const r of rounds) {
        const why = "why" in r ? r.why : undefined;
        expect(why, id).toBeTruthy();
        expect((why?.match(/\*/g) ?? []).length % 2, `${id}: ${why}`).toBe(0);
        expect(why, `${id}: ${why}`).toMatch(/\*[^*]+\*/);
      }
    }
  }
});
