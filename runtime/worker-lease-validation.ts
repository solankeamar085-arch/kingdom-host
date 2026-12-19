/**
 * Worker lease/fencing validation primitives.
 * These pure checks do not claim jobs or authenticate workers; the database
 * claim must be atomic and the lease/fencing token must be checked in its UPDATE.
 */
export type WorkerLeaseClaim = {
  jobId: string;
  workerId: string;
  fencingToken: number;
  leaseUntil: string;
};

export type LeaseValidation = { valid: true } | { valid: false; reason: string };

const IDENTIFIER = /^[a-zA-Z0-9_-]{8,100}$/;

export function validateWorkerLeaseClaim(input: unknown, nowMs = Date.now()): LeaseValidation {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { valid: false, reason: "Lease claim must be an object." };
  }
  const claim = input as Record<string, unknown>;
  const allowed = ["jobId", "workerId", "fencingToken", "leaseUntil"];
  if (Object.keys(claim).some((key) => !allowed.includes(key))) {
    return { valid: false, reason: "Unexpected lease claim fields." };
  }
  if (typeof claim.jobId !== "string" || !IDENTIFIER.test(claim.jobId) ||
      typeof claim.workerId !== "string" || !IDENTIFIER.test(claim.workerId)) {
    return { valid: false, reason: "Invalid job or worker identifier." };
  }
  if (!Number.isSafeInteger(claim.fencingToken) || (claim.fencingToken as number) < 1) {
    return { valid: false, reason: "Fencing token must be a positive safe integer." };
  }
  if (typeof claim.leaseUntil !== "string") {
    return { valid: false, reason: "Invalid lease expiry." };
  }
  const expiry = Date.parse(claim.leaseUntil);
  if (!Number.isFinite(expiry) || new Date(expiry).toISOString() !== claim.leaseUntil) {
    return { valid: false, reason: "Lease expiry must be canonical ISO 8601 UTC." };
  }
  if (expiry <= nowMs) return { valid: false, reason: "Lease has expired." };
  return { valid: true };
}

/** Reject acknowledgements from a previous lease generation. */
export function validateFencingToken(currentToken: unknown, suppliedToken: unknown): LeaseValidation {
  if (!Number.isSafeInteger(currentToken) || (currentToken as number) < 1 ||
      !Number.isSafeInteger(suppliedToken) || (suppliedToken as number) < 1) {
    return { valid: false, reason: "Fencing tokens must be positive safe integers." };
  }
  if (currentToken !== suppliedToken) {
    return { valid: false, reason: "Stale fencing token." };
  }
  return { valid: true };
}
