import { describe, expect, it } from "vitest";
import { validateFencingToken } from "./worker-lease-validation";

describe("fencing generations", () => {
  it("allows only the exact active generation", () => {
    expect(validateFencingToken(8, 8).valid).toBe(true);
    expect(validateFencingToken(9, 8)).toEqual({ valid: false, reason: "Stale fencing token." });
    expect(validateFencingToken(8, 7).valid).toBe(false);
  });
  it("fails closed for invalid, zero, negative, or unsafe generations", () => {
    for (const value of [0, -1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, "8", null]) {
      expect(validateFencingToken(8, value).valid).toBe(false);
    }
    expect(validateFencingToken(0, 1).valid).toBe(false);
  });
});
