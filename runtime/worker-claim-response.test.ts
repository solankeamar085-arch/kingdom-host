import { describe, expect, it } from "vitest";
import { validateClaimResponse } from "./worker-claim-response";

const workerId = "KINGDOM_WORKER_01";
const valid = { job: {
  id: "job_12345678",
  deploymentId: "deploy_12345678",
  action: "prepare",
  attempt: 1,
  fencingToken: 2,
  leaseWorkerId: workerId,
  leaseUntil: "2026-12-19T08:10:00.000Z",
}};

describe("worker claim response validation", () => {
  it("accepts a well-formed metadata-only claim for this worker", () => {
    const result = validateClaimResponse(valid, workerId);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.job.action).toBe("prepare");
  });

  it("rejects unexpected source, command, or secret fields", () => {
    expect(validateClaimResponse({ job: { ...valid.job, sourceUrl: "https://example.test/repo" } }, workerId))
      .toEqual({ ok: false, reason: "unexpected_fields" });
    expect(validateClaimResponse({ ...valid, accessToken: "secret" }, workerId))
      .toEqual({ ok: false, reason: "unexpected_fields" });
  });

  it("rejects malformed job identifiers, action, counters, and timestamps", () => {
    expect(validateClaimResponse({ job: { ...valid.job, id: "x" } }, workerId).ok).toBe(false);
    expect(validateClaimResponse({ job: { ...valid.job, action: "shell" } }, workerId).ok).toBe(false);
    expect(validateClaimResponse({ job: { ...valid.job, attempt: 0 } }, workerId).ok).toBe(false);
    expect(validateClaimResponse({ job: { ...valid.job, fencingToken: -1 } }, workerId).ok).toBe(false);
    expect(validateClaimResponse({ job: { ...valid.job, leaseUntil: "tomorrow" } }, workerId).ok).toBe(false);
  });

  it("rejects claims assigned to a different worker", () => {
    expect(validateClaimResponse({ job: { ...valid.job, leaseWorkerId: "KINGDOM_WORKER_02" } }, workerId))
      .toEqual({ ok: false, reason: "wrong_worker" });
  });

  it("rejects null, arrays, missing jobs, and malformed outer objects", () => {
    expect(validateClaimResponse(null, workerId).ok).toBe(false);
    expect(validateClaimResponse([], workerId).ok).toBe(false);
    expect(validateClaimResponse({}, workerId).ok).toBe(false);
    expect(validateClaimResponse({ job: valid.job, extra: true }, workerId).ok).toBe(false);
  });
});
