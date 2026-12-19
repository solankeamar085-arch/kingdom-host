import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

/**
 * Delete expired worker nonce records in bounded batches.
 * Uses database time and a hard maximum batch size to avoid a large cleanup
 * operation competing with control-plane traffic.
 */
export async function cleanupExpiredWorkerNonces(batchSize = 250): Promise<number> {
  if (!Number.isSafeInteger(batchSize) || batchSize < 1) {
    throw new Error("Cleanup batch size must be a positive safe integer.");
  }
  const boundedBatch = Math.min(batchSize, 500);
  const rows = await prisma.$queryRaw<{ deleted: bigint }[]>(Prisma.sql`
    WITH expired AS (
      SELECT "id"
      FROM "WorkerNonce"
      WHERE "expiresAt" < NOW()
      ORDER BY "expiresAt" ASC
      LIMIT ${boundedBatch}
      FOR UPDATE SKIP LOCKED
    ),
    removed AS (
      DELETE FROM "WorkerNonce"
      WHERE "id" IN (SELECT "id" FROM expired)
      RETURNING 1
    )
    SELECT COUNT(*)::bigint AS deleted FROM removed
  `);
  return Number(rows[0]?.deleted ?? BigInt(0));
}
