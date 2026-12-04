import { describe, expect, it } from "vitest";
import { verseWords, wordAt } from "../src/play/verse-words";

describe("verse words (Nghe đồng dao lights the word being read)", () => {
  const words = verseWords("Con mèo mà trèo cây cau,");

  it("splits a line into the words shown, punctuation kept", () => {
    expect(words).toEqual(["Con", "mèo", "mà", "trèo", "cây", "cau,"]);
    expect(verseWords("  Con   vỏi  ")).toEqual(["Con", "vỏi"]);
    expect(verseWords("")).toEqual([]);
  });

  it("starts on the first word and ends on the last", () => {
    expect(wordAt(words, 0)).toBe(0);
    expect(wordAt(words, 0.03)).toBe(0);
    expect(wordAt(words, 1)).toBe(5);
    expect(wordAt(words, 0.97)).toBe(5);
  });

  it("moves forward through every word, never back", () => {
    let last = 0;
    const seen = new Set<number>();
    for (let f = 0; f <= 1.0001; f += 0.01) {
      const w = wordAt(words, f);
      expect(w).toBeGreaterThanOrEqual(last);
      last = w;
      seen.add(w);
    }
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("is in the middle of the line halfway through", () => {
    expect([2, 3]).toContain(wordAt(words, 0.5));
  });

  it("handles odd input", () => {
    expect(wordAt([], 0.5)).toBe(-1);
    expect(wordAt(words, Number.NaN)).toBe(0);
    expect(wordAt(words, -1)).toBe(0);
    expect(wordAt(words, 2)).toBe(5);
  });
});

it("follows measured word times when a line has them", async () => {
  const { wordAtTime } = await import("../src/play/verse-words");
  const words = ["Con", "vỏi", "con", "voi,"];
  const starts = [0.1, 0.4, 0.75, 1.0];
  expect(wordAtTime(words, 0.5, 0.05, starts)).toBe(0);
  expect(wordAtTime(words, 0.5, 0.5, starts)).toBe(1);
  expect(wordAtTime(words, 0.5, 0.8, starts)).toBe(2);
  expect(wordAtTime(words, 0.5, 1.3, starts)).toBe(3);
  // Without times (or a count that does not match) it falls back to the estimate.
  expect(wordAtTime(words, 0.99, 0.05, undefined)).toBe(3);
  expect(wordAtTime(words, 0.99, 0.05, [0.1])).toBe(3);
});
