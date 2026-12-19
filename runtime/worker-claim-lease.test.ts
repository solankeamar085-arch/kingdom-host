import { describe, expect, it } from "vitest";
import { evaluateClaimLease } from "./worker-claim-lease";
import type { ClaimedWorkerJob } from "./worker-claim-response";

const job: ClaimedWorkerJob = {
  id: "job_12345678",
  deploymentId: "deploy_12345678",
  action: "prepare",
  attempt: 1,
  fencingToken: 2,
  leaseWorkerId: "KINGDOM_WORKER_01",
  leaseUntil: "2026-12-19T08:10:00.000Z",
};

describe("worker claim lease evaluation", () => {
  it("accepts a lease with enough remaining time without executing code", () => {
    expect(evaluateClaimLease(job, Date.parse("2026-12-19T08:09:50.000Z"))).toMatchObject({
      kind: "accepted_metadata_only",
      remainingLeaseMs: 10_000,
    });
  });

  it("rejects expired leases", () => {
    expect(evaluateClaimLease(job, Date.parse("2026-12-19T08:10:00.000Z"))).toEqual({
      kind: "reject", reason: "lease_expired",
    });
  });

  it("rejects leases below the minimum remaining window", () => {
    expect(evaluateClaimLease(job, Date.parse("2026-12-19T08:09:57.000Z"))).toEqual({
      kind: "reject", reason: "lease_too_short",
    });
  });

  it("rejects invalid clocks and minimum values", () => {
    expect(evaluateClaimLease(job, Number.NaN)).toEqual({ kind: "reject", reason: "invalid_clock" });
    expect(evaluateClaimLease(job, 0, 0)).toEqual({ kind: "reject", reason: "invalid_clock" });
  });
});
