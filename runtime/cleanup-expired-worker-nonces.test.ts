import { describe, expect, it } from "vitest";

function boundedBatchSize(size: number): number {
  if (!Number.isSafeInteger(size) || size < 1) throw new Error("invalid batch");
  return Math.min(size, 500);
}

describe("expired worker nonce cleanup batch policy", () => {
  it("allows small positive safe batch sizes", () => {
    expect(boundedBatchSize(1)).toBe(1);
    expect(boundedBatchSize(250)).toBe(250);
  });
  it("caps batch size to protect database load", () => {
    expect(boundedBatchSize(10000)).toBe(500);
  });
  it("rejects zero, negative, fractional, and unsafe values", () => {
    for (const size of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => boundedBatchSize(size)).toThrow();
    }
  });
});
