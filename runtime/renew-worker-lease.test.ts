import { describe, expect, it } from "vitest";

describe("worker lease renewal bounds", () => {
  it("documents a narrow heartbeat lease window", () => {
    const valid = (seconds: number) => Number.isSafeInteger(seconds) && seconds >= 15 && seconds <= 120;
    expect(valid(15)).toBe(true);
    expect(valid(60)).toBe(true);
    expect(valid(120)).toBe(true);
    for (const seconds of [0, 14, 121, -1, 1.5, NaN, Infinity]) expect(valid(seconds)).toBe(false);
  });
});
