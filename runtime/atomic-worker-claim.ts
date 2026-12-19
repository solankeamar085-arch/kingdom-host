/**
 * Atomic database lease claim primitive for an authenticated worker service.
 * This module does not expose an HTTP endpoint and must only be called after
 * worker identity authentication/authorization has succeeded.
 */
import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

export type ClaimedRunnerJob = {
  id: string;
  deploymentId: string;
  action: string;
  attempt: number;
  fencingToken: number;
  leaseWorkerId: string;
  leaseUntil: Date;
};

export type AtomicClaimResult =
  | { ok: true; job: ClaimedRunnerJob }
  | { ok: false; reason: "not_claimable" };

/**
 * Claim one known job ID with a single conditional UPDATE.
 * The database clock is authoritative for availability and lease expiry.
 * Lease duration is bounded to 15–120 seconds to avoid accidental long locks.
 */
export async function claimRunnerJobAtomically(input: {
  jobId: string;
  authenticatedWorkerId: string;
  leaseSeconds: number;
}): Promise<AtomicClaimResult> {
  if (!/^[a-zA-Z0-9_-]{8,100}$/.test(input.jobId) ||
      !/^[a-zA-Z0-9_-]{8,100}$/.test(input.authenticatedWorkerId) ||
      !Number.isSafeInteger(input.leaseSeconds) || input.leaseSeconds < 15 || input.leaseSeconds > 120) {
    return { ok: false, reason: "not_claimable" };
  }

  const rows = await prisma.$queryRaw<ClaimedRunnerJob[]>(Prisma.sql`
    UPDATE "RunnerJob"
    SET "status" = 'preparing',
        "attempt" = "attempt" + 1,
        "fencingToken" = "fencingToken" + 1,
        "leaseWorkerId" = ${input.authenticatedWorkerId},
        "leaseUntil" = NOW() + (${input.leaseSeconds} * INTERVAL '1 second'),
        "heartbeatAt" = NOW(),
        "updatedAt" = NOW()
    WHERE "id" = ${input.jobId}
      AND "status" = 'queued'
      AND "availableAt" <= NOW()
      AND "attempt" < "maxAttempts"
      AND ("leaseUntil" IS NULL OR "leaseUntil" <= NOW())
    RETURNING "id", "deploymentId", "action", "attempt", "fencingToken",
              "leaseWorkerId", "leaseUntil"
  `);

  if (rows.length !== 1) return { ok: false, reason: "not_claimable" };
  return { ok: true, job: rows[0] };
}
