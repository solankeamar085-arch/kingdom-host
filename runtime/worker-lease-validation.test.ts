import { describe, expect, it } from "vitest";
import { validateFencingToken, validateWorkerLeaseClaim } from "./worker-lease-validation";

const now = Date.parse("2026-12-19T10:00:00.000Z");
const claim = {
  jobId: "job_12345678", workerId: "worker_123456", fencingToken: 2,
  leaseUntil: "2026-12-19T10:01:00.000Z",
};

describe("worker lease and fencing validation", () => {
  it("accepts a well-formed future lease", () => {
    expect(validateWorkerLeaseClaim(claim, now)).toEqual({ valid: true });
  });
  it("rejects expired and malformed leases", () => {
    expect(validateWorkerLeaseClaim({ ...claim, leaseUntil: "2026-12-19T09:59:00.000Z" }, now).valid).toBe(false);
    expect(validateWorkerLeaseClaim({ ...claim, leaseUntil: "tomorrow" }, now).valid).toBe(false);
    expect(validateWorkerLeaseClaim({ ...claim, fencingToken: 0 }, now).valid).toBe(false);
    expect(validateWorkerLeaseClaim({ ...claim, extra: "payload" }, now).valid).toBe(false);
    expect(validateWorkerLeaseClaim(null, now).valid).toBe(false);
  });
  it("requires the current fencing token, rejecting late worker attempts", () => {
    expect(validateFencingToken(2, 2)).toEqual({ valid: true });
    expect(validateFencingToken(3, 2).valid).toBe(false);
    expect(validateFencingToken(2, 0).valid).toBe(false);
  });
});
