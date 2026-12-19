import { describe, expect, it } from "vitest";
import { validateAtomicTransitionPreflight } from "./atomic-state-transition";

const base = {
  currentState: "ready",
  expectedState: "ready",
  nextState: "starting",
  currentVersion: 4,
  expectedVersion: 4,
};

describe("atomic state transition CAS preflight", () => {
  it("accepts matching state/version and increments version", () => {
    expect(validateAtomicTransitionPreflight(base)).toEqual({
      valid: true, from: "ready", to: "starting", nextVersion: 5,
    });
  });

  it("rejects stale expected state or version", () => {
    expect(validateAtomicTransitionPreflight({ ...base, expectedState: "running" }).valid).toBe(false);
    expect(validateAtomicTransitionPreflight({ ...base, expectedVersion: 3 }).valid).toBe(false);
  });

  it("rejects invalid, negative, fractional, or unsafe versions", () => {
    for (const version of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1, "4", null]) {
      expect(validateAtomicTransitionPreflight({ ...base, currentVersion: version }).valid).toBe(false);
    }
  });

  it("rejects invalid lifecycle jumps and unknown states", () => {
    expect(validateAtomicTransitionPreflight({ ...base, nextState: "running" }).valid).toBe(false);
    expect(validateAtomicTransitionPreflight({ ...base, currentState: "unknown" }).valid).toBe(false);
  });

  it("rejects version overflow", () => {
    expect(validateAtomicTransitionPreflight({
      ...base, currentVersion: Number.MAX_SAFE_INTEGER, expectedVersion: Number.MAX_SAFE_INTEGER,
    }).valid).toBe(false);
  });
});
