import type { ClaimedWorkerJob } from "./worker-claim-response";

export type WorkerJobDecision =
  | { kind: "reject"; reason: "lease_expired" | "lease_too_short" | "invalid_clock" }
  | { kind: "accepted_metadata_only"; job: ClaimedWorkerJob; remainingLeaseMs: number };

/**
 * Checks the lease window before a worker considers a claim.
 * This is only a lifecycle gate; it does not download or execute project code.
 */
export function evaluateClaimLease(
  job: ClaimedWorkerJob,
  nowMs: number = Date.now(),
  minimumRemainingLeaseMs: number = 5_000,
): WorkerJobDecision {
  if (!Number.isFinite(nowMs) || !Number.isSafeInteger(minimumRemainingLeaseMs) || minimumRemainingLeaseMs < 1) {
    return { kind: "reject", reason: "invalid_clock" };
  }

  const leaseUntilMs = Date.parse(job.leaseUntil);
  if (!Number.isFinite(leaseUntilMs) || leaseUntilMs <= nowMs) {
    return { kind: "reject", reason: "lease_expired" };
  }

  const remainingLeaseMs = leaseUntilMs - nowMs;
  if (remainingLeaseMs < minimumRemainingLeaseMs) {
    return { kind: "reject", reason: "lease_too_short" };
  }

  return { kind: "accepted_metadata_only", job, remainingLeaseMs };
}
