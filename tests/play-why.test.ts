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

it("explains every answer in Thế giới quanh bé and Bé và gia đình", async () => {
  const { WORLD_CONTENT } = await import("../src/play/content/world");
  const { FAMILY_CONTENT } = await import("../src/play/content/family");
  for (const [id, content] of Object.entries({ ...WORLD_CONTENT, ...FAMILY_CONTENT })) {
    for (const level of [0, 1, 2] as const) for (let s = 1; s <= 30; s++) {
      const rounds = content.rounds(level, seeded(s * 5 + level));
      expect(rounds.length, id).toBeGreaterThanOrEqual(2);
      expect(rounds.length, id).toBeLessThanOrEqual(4);
      for (const r of rounds) {
        const why = "why" in r ? r.why : undefined;
        expect(why, `${id} ${r.prompt}`).toMatch(/\*[^*]+\*/);
        expect((why?.match(/\*/g) ?? []).length % 2, `${id}: ${why}`).toBe(0);
      }
    }
  }
});

it("explains every answer in Màu sắc và nghệ thuật (flip cards excepted)", async () => {
  const { COLOR_ART_CONTENT } = await import("../src/play/content/colors-art");
  for (const [id, content] of Object.entries(COLOR_ART_CONTENT)) {
    for (const level of [0, 1, 2] as const) for (let s = 1; s <= 30; s++) {
      const rounds = content.rounds(level, seeded(s * 3 + level));
      expect(rounds.length, id).toBeGreaterThanOrEqual(2);
      expect(rounds.length, id).toBeLessThanOrEqual(4);
      for (const r of rounds) if (r.kind !== "flip" && r.kind !== "pop" && r.kind !== "match") {
        expect("why" in r ? r.why : undefined, `${id} ${r.prompt}`).toMatch(/\*[^*]+\*/);
      }
    }
  }
});
