import { describe, expect, it } from "vitest";
import { ALL_GAMES, PACK_GAMES, gamesForArea } from "../src/play/catalog";
import { LETTER_CONTENT } from "../src/play/content/alphabet";
import { COMBINED_CONTENT } from "../src/play/content/combined";
import { soundsAlike } from "../src/play/content/language";
import { LISTEN_CONTENT } from "../src/play/content/listening";
import { TRACE_CURSIVE, TRACE_LETTERS, TRACE_UPPER } from "../src/play/content/trace-letters";
import { seeded } from "../src/play/engine/random";
import type { Level, Round } from "../src/play/engine/types";
import { ITEMS } from "../src/play/items";
import { traceAdvance } from "../src/play/templates/trace-advance";

const LEVELS: Level[] = [0, 1, 2];
const CONTENT = { ...LISTEN_CONTENT, ...LETTER_CONTENT, ...COMBINED_CONTENT };
const each = (id: string) => LEVELS.flatMap((level) => Array.from({ length: 40 }, (_, s) => ({ level, rounds: CONTENT[id]!.rounds(level, seeded(s * 17 + level)) })));
const glyphs = (r: Round): string[] => r.kind === "choose" ? r.cards.flatMap((c) => ("glyph" in c.pic ? [c.pic.glyph] : [])) : [];

describe("Bé nghe giỏi and Chữ cái (plan 30/11/2026)", () => {
  // Nam 01/12/2026: one game per kind of play, never split by topic or letter group.
  it("has 8 Bé nghe giỏi and 12 Chữ cái games", () => {
    expect(gamesForArea("be-nghe-gioi")).toHaveLength(8);
    expect(gamesForArea("chu-cai")).toHaveLength(12);
    for (const area of ["be-nghe-gioi", "chu-cai"] as const) {
      const titles = gamesForArea(area).map((g) => g.title);
      expect(new Set(titles).size, area).toBe(titles.length);
    }
    expect(new Set(ALL_GAMES.map((g) => g.id)).size).toBe(ALL_GAMES.length);
  });

  it("gives every new lesson content", () => {
    for (const g of PACK_GAMES) expect(CONTENT[g.id], g.id).toBeDefined();
  });

  for (const id of Object.keys(CONTENT)) {
    it(`${id}: every round is well formed`, () => {
      for (const { rounds } of each(id)) {
        expect(rounds.length).toBeGreaterThan(0);
        for (const r of rounds) {
          expect(r.prompt.length).toBeGreaterThan(5);
          if (r.kind === "choose") {
            const ids = r.cards.map((c) => c.id);
            expect(new Set(ids).size).toBe(ids.length);
            r.answers.forEach((a) => expect(ids).toContain(a));
            expect(r.cards.length).toBeGreaterThan(r.answers.length);
            r.cards.forEach((c) => { if ("item" in c.pic) expect(ITEMS[c.pic.item]).toBeDefined(); });
          } else if (r.kind === "match") {
            expect(Object.keys(r.pairs).sort()).toEqual(r.top.map((c) => c.id).sort());
            expect(Object.values(r.pairs).sort()).toEqual(r.bottom.map((c) => c.id).sort());
          } else if (r.kind === "fill") {
            const tray = r.tray.map((c) => c.id);
            expect(new Set(tray).size).toBe(tray.length);
            r.cells.flatMap((c) => ("gap" in c ? [c.gap] : [])).forEach((g) => expect(tray).toContain(g));
          } else if (r.kind === "pop") {
            expect(r.answers.length).toBeGreaterThan(0);
          } else if (r.kind === "scene") {
            expect(r.answers.length).toBeGreaterThan(1);
            const spots = new Set(r.marks.map((m) => `${m.x},${m.y}`));
            expect(spots.size).toBe(r.marks.length);
          } else if (r.kind === "trace") {
            expect(r.strokes.length).toBeGreaterThan(0);
          }
        }
      }
    });
  }

  it("never puts letters that sound alike on one listening board", () => {
    for (const id of ["nghe-chon-chu", "nghe-chon-chu-2", "nghe-chon-chu-3"]) {
      const content = CONTENT[id] ?? null;
      if (!content) continue;
      for (const { rounds } of each(id)) for (const r of rounds) {
        if (r.kind !== "choose") continue;
        const target = r.answers[0]!;
        glyphs(r).filter((l) => l !== target).forEach((l) => expect(soundsAlike(l, target)).toBe(false));
      }
    }
  });

  it("Điền chữ còn thiếu shows the tone already: every vowel choice has the same tone", () => {
    for (const { rounds } of each("dien-chu-thieu")) for (const r of rounds) {
      if (r.kind !== "fill") continue;
      const tones = r.tray.map((c) => c.id.normalize("NFD").replace(/[^\u0300\u0301\u0303\u0309\u0323]/g, ""));
      expect(new Set(tones).size).toBe(1);
    }
  });

  it("a finger that follows each stroke traces every letter", () => {
    for (const strokes of [...Object.values(TRACE_LETTERS), ...Object.values(TRACE_UPPER), ...Object.values(TRACE_CURSIVE)]) for (const stroke of strokes) {
      let at = 0;
      for (const [x, y] of stroke) { const next = traceAdvance(stroke, at, x + 2, y - 2, 9); if (next > at) at = next; }
      expect(at).toBe(stroke.length - 1);
    }
  });

  it("a finger that jumps to the end of a stroke does not finish it", () => {
    const stroke = TRACE_LETTERS.l![0]!;
    const end = stroke[stroke.length - 1]!;
    expect(traceAdvance(stroke, 0, end[0], end[1], 12)).toBe(-1);
  });
});

// Nam 02/12/2026: all 29 letters in each kind of writing.
it("has every letter of the alphabet in all three kinds of writing", () => {
  const ALPHABET = ["a", "ă", "â", "b", "c", "d", "đ", "e", "ê", "g", "h", "i", "k", "l", "m", "n", "o", "ô", "ơ", "p", "q", "r", "s", "t", "u", "ư", "v", "x", "y"];
  for (const l of ALPHABET) {
    expect(TRACE_LETTERS[l]?.length, l).toBeGreaterThan(0);
    expect(TRACE_UPPER[l.toUpperCase()]?.length, l).toBeGreaterThan(0);
    expect(TRACE_CURSIVE[l]?.length, l).toBeGreaterThan(0);
  }
});
