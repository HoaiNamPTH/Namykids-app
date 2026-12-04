import { describe, expect, it } from "vitest";
import { checkParentGate, makeParentGate } from "../src/play/account/parent-gate";

describe("parent gate", () => {
  it("asks a multiplication in words, never in digits", () => {
    for (let i = 0; i < 50; i++) {
      const q = makeParentGate();
      expect(q.text).not.toMatch(/\d/);
      expect(q.text).toContain("nhân");
      expect(q.answer).toBeGreaterThanOrEqual(9);
      expect(q.answer).toBeLessThanOrEqual(81);
    }
  });

  it("only accepts the exact typed answer", () => {
    const q = makeParentGate(() => 0.5); // 3 + 3 = 6 -> "Sáu nhân sáu" = 36
    expect(q.text).toBe("Sáu nhân sáu bằng bao nhiêu?");
    expect(checkParentGate(q, "36")).toBe(true);
    expect(checkParentGate(q, " 36 ")).toBe(true);
    expect(checkParentGate(q, "35")).toBe(false);
    expect(checkParentGate(q, "")).toBe(false);
    expect(checkParentGate(q, "3a")).toBe(false);
  });
});
