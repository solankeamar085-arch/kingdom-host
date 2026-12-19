/**
 * Pure policy for deciding whether a RunnerJob may be claimed.
 * Actual claiming must be a single conditional database UPDATE/transaction,
 * increment attempt as the fencing generation, and persist leaseUntil.
 */
export type ClaimCandidate = {
  status: unknown;
  attempt: unknown;
  maxAttempts: unknown;
  availableAt: unknown;
  leaseUntil: unknown;
};
export type ClaimPolicy = { eligible: true; nextAttempt: number } | { eligible: false; reason: string };

export function validateClaimCandidate(candidate: ClaimCandidate, nowMs = Date.now()): ClaimPolicy {
  if (candidate.status !== "queued") return { eligible: false, reason: "Job is not queued." };
  if (!Number.isSafeInteger(candidate.attempt) || (candidate.attempt as number) < 0 ||
      !Number.isSafeInteger(candidate.maxAttempts) || (candidate.maxAttempts as number) < 1) {
    return { eligible: false, reason: "Invalid attempt limits." };
  }
  if ((candidate.attempt as number) >= (candidate.maxAttempts as number)) {
    return { eligible: false, reason: "Retry limit reached." };
  }
  const availableAt = candidate.availableAt instanceof Date
    ? candidate.availableAt.getTime()
    : typeof candidate.availableAt === "string" ? Date.parse(candidate.availableAt) : NaN;
  if (!Number.isFinite(availableAt)) return { eligible: false, reason: "Invalid availability timestamp." };
  if (availableAt > nowMs) return { eligible: false, reason: "Job is not available yet." };
  if (candidate.leaseUntil !== null && candidate.leaseUntil !== undefined) {
    const leaseUntil = candidate.leaseUntil instanceof Date
      ? candidate.leaseUntil.getTime()
      : typeof candidate.leaseUntil === "string" ? Date.parse(candidate.leaseUntil) : NaN;
    if (!Number.isFinite(leaseUntil)) return { eligible: false, reason: "Invalid lease timestamp." };
    if (leaseUntil > nowMs) return { eligible: false, reason: "Job still has an active lease." };
  }
  return { eligible: true, nextAttempt: (candidate.attempt as number) + 1 };
}
