/**
 * Secure queue-wide worker claim primitive.
 * Call only after HMAC authentication, nonce consumption, and provisioned-worker
 * allowlist authorization. It claims one eligible job without caller-supplied IDs.
 * Metadata only: this never fetches or executes member code.
 */
import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

export type QueueClaim = {
  id: string;
  deploymentId: string;
  action: string;
  attempt: number;
  fencingToken: number;
  leaseWorkerId: string;
  leaseUntil: Date;
};

export type QueueClaimResult =
  | { ok: true; job: QueueClaim }
  | { ok: false; reason: "empty_queue" | "invalid_input" };

/**
 * PostgreSQL CTE + FOR UPDATE SKIP LOCKED + conditional UPDATE:
 * concurrent workers skip a row another transaction is locking, and the
 * selected job's lease/attempt/fencing fields change atomically.
 */
export async function claimNextRunnerJob(input: {
  authenticatedWorkerId: string;
  leaseSeconds: number;
}): Promise<QueueClaimResult> {
  if (!/^[A-Z0-9_]{8,80}$/.test(input.authenticatedWorkerId) ||
      !Number.isSafeInteger(input.leaseSeconds) ||
      input.leaseSeconds < 15 || input.leaseSeconds > 120) {
    return { ok: false, reason: "invalid_input" };
  }

  const rows = await prisma.$queryRaw<QueueClaim[]>(Prisma.sql`
    WITH candidate AS (
      SELECT "id"
      FROM "RunnerJob"
      WHERE "status" = 'queued'
        AND "availableAt" <= NOW()
        AND "attempt" < "maxAttempts"
        AND ("leaseUntil" IS NULL OR "leaseUntil" <= NOW())
      ORDER BY "availableAt" ASC, "createdAt" ASC
      FOR UPDATE SKIP LOCKED
      LIMIT 1
    )
    UPDATE "RunnerJob" AS job
    SET "status" = 'preparing',
        "attempt" = job."attempt" + 1,
        "fencingToken" = job."fencingToken" + 1,
        "leaseWorkerId" = ${input.authenticatedWorkerId},
        "leaseUntil" = NOW() + (${input.leaseSeconds} * INTERVAL '1 second'),
        "heartbeatAt" = NOW(),
        "updatedAt" = NOW()
    FROM candidate
    WHERE job."id" = candidate."id"
      AND job."status" = 'queued'
      AND job."availableAt" <= NOW()
      AND job."attempt" < job."maxAttempts"
    RETURNING job."id", job."deploymentId", job."action", job."attempt",
              job."fencingToken", job."leaseWorkerId", job."leaseUntil"
  `);

  if (rows.length === 0) return { ok: false, reason: "empty_queue" };
  if (rows.length !== 1) throw new Error("Queue claim returned an unexpected row count.");
  return { ok: true, job: rows[0] };
}
