/**
 * Lease renewal primitive for an already-authenticated worker.
 * Renewal is conditional on current owner, fencing generation, and an
 * unexpired lease; stale workers cannot revive an expired/replaced lease.
 */
import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

export type LeaseRenewalResult =
  | { ok: true; leaseUntil: Date }
  | { ok: false; reason: "invalid_input" | "stale_lease" };

export async function renewRunnerJobLease(input: {
  jobId: string;
  authenticatedWorkerId: string;
  fencingToken: number;
  leaseSeconds: number;
}): Promise<LeaseRenewalResult> {
  if (!/^[a-zA-Z0-9_-]{8,100}$/.test(input.jobId) ||
      !/^[a-zA-Z0-9_-]{8,100}$/.test(input.authenticatedWorkerId) ||
      !Number.isSafeInteger(input.fencingToken) || input.fencingToken < 1 ||
      !Number.isSafeInteger(input.leaseSeconds) || input.leaseSeconds < 15 || input.leaseSeconds > 120) {
    return { ok: false, reason: "invalid_input" };
  }
  const rows = await prisma.$queryRaw<{ leaseUntil: Date }[]>(Prisma.sql`
    UPDATE "RunnerJob"
    SET "leaseUntil" = NOW() + (${input.leaseSeconds} * INTERVAL '1 second'),
        "heartbeatAt" = NOW(),
        "updatedAt" = NOW()
    WHERE "id" = ${input.jobId}
      AND "leaseWorkerId" = ${input.authenticatedWorkerId}
      AND "fencingToken" = ${input.fencingToken}
      AND "leaseUntil" > NOW()
      AND "status" IN ('preparing', 'ready', 'starting', 'running', 'stopping')
    RETURNING "leaseUntil"
  `);
  if (rows.length !== 1) return { ok: false, reason: "stale_lease" };
  return { ok: true, leaseUntil: rows[0].leaseUntil };
}
