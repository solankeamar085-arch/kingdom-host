import { describe, expect, it } from "vitest";
import { validateClaimCandidate } from "./worker-claim-policy";

const now = Date.parse("2026-12-19T10:00:00.000Z");
const candidate = {
  status: "queued", attempt: 0, maxAttempts: 3,
  availableAt: "2026-12-19T09:59:00.000Z", leaseUntil: null,
};

describe("worker claim eligibility", () => {
  it("accepts a queued, due job within retry budget", () => {
    expect(validateClaimCandidate(candidate, now)).toEqual({ eligible: true, nextAttempt: 1 });
  });
  it("rejects non-queued, future, leased, and exhausted jobs", () => {
    expect(validateClaimCandidate({ ...candidate, status: "running" }, now).eligible).toBe(false);
    expect(validateClaimCandidate({ ...candidate, availableAt: "2026-12-19T10:01:00.000Z" }, now).eligible).toBe(false);
    expect(validateClaimCandidate({ ...candidate, leaseUntil: "2026-12-19T10:01:00.000Z" }, now).eligible).toBe(false);
    expect(validateClaimCandidate({ ...candidate, attempt: 3 }, now).eligible).toBe(false);
  });
  it("rejects malformed attempt counts and timestamps", () => {
    expect(validateClaimCandidate({ ...candidate, attempt: -1 }, now).eligible).toBe(false);
    expect(validateClaimCandidate({ ...candidate, maxAttempts: 0 }, now).eligible).toBe(false);
    expect(validateClaimCandidate({ ...candidate, availableAt: "not a date" }, now).eligible).toBe(false);
  });
});
