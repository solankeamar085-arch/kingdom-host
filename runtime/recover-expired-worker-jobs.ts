/**
 * Bounded recovery of jobs whose worker lease expired.
 * Uses database time, row locks, and increments the fencing generation so a
 * stale worker cannot heartbeat/ack after recovery. This is metadata-only.
 */
import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

export type RecoveredJob = {
  id: string;
  status: string;
  attempt: number;
  fencingToken: number;
  availableAt: Date;
};
export type RecoveryResult = { recovered: RecoveredJob[]; scannedLimit: number };

export async function recoverExpiredWorkerJobs(batchSize = 50): Promise<RecoveryResult> {
  if (!Number.isSafeInteger(batchSize) || batchSize < 1 || batchSize > 100) {
    throw new Error("Recovery batch size must be an integer from 1 to 100.");
  }
  const recovered = await prisma.$queryRaw<RecoveredJob[]>(Prisma.sql`
    WITH expired AS (
      SELECT "id"
      FROM "RunnerJob"
      WHERE "leaseUntil" <= NOW()
        AND "leaseWorkerId" IS NOT NULL
        AND "status" IN ('preparing', 'ready', 'starting', 'running', 'stopping')
      ORDER BY "leaseUntil" ASC
      FOR UPDATE SKIP LOCKED
      LIMIT ${batchSize}
    )
    UPDATE "RunnerJob" AS job
    SET "status" = CASE
          WHEN job."attempt" >= job."maxAttempts" THEN 'failed'
          ELSE 'queued'
        END,
        "availableAt" = CASE
          WHEN job."attempt" >= job."maxAttempts" THEN job."availableAt"
          ELSE NOW() + LEAST(300, GREATEST(5, job."attempt" * 15)) * INTERVAL '1 second'
        END,
        "leaseUntil" = NULL,
        "leaseWorkerId" = NULL,
        "fencingToken" = job."fencingToken" + 1,
        "lastError" = CASE
          WHEN job."attempt" >= job."maxAttempts" THEN 'Worker lease expired; retry limit reached.'
          ELSE 'Worker lease expired; job queued for retry.'
        END,
        "updatedAt" = NOW()
    FROM expired
    WHERE job."id" = expired."id"
    RETURNING job."id", job."status", job."attempt", job."fencingToken", job."availableAt"
  `);
  return { recovered, scannedLimit: batchSize };
}
