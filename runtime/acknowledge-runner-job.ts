import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { isRunnerState, validateRunnerStateTransition, type RunnerState } from "./runner-state-transition";

export type WorkerAckInput = {
  jobId: string;
  workerId: string;
  fencingToken: number;
  expectedStatus: RunnerState;
  nextStatus: RunnerState;
  resultCode: "ok" | "failed";
  errorMessage?: string;
};
export type WorkerAckResult = { acknowledged: true; status: RunnerState } | { acknowledged: false; reason: "invalid_input" | "invalid_transition" | "stale_lease" };

/**
 * Atomically acknowledges a worker result only for the current unexpired lease.
 * The fencing token prevents an old worker from updating a reclaimed job.
 * Caller must authenticate HMAC, consume nonce, authorize route scope, and
 * validate the bounded JSON body before invoking this database primitive.
 */
export async function acknowledgeRunnerJob(input: WorkerAckInput): Promise<WorkerAckResult> {
  if (!/^[a-zA-Z0-9_-]{8,100}$/.test(input.jobId) ||
      !/^[A-Z0-9_]{8,80}$/.test(input.workerId) ||
      !Number.isSafeInteger(input.fencingToken) || input.fencingToken < 1 ||
      !isRunnerState(input.expectedStatus) || !isRunnerState(input.nextStatus) ||
      !["ok", "failed"].includes(input.resultCode) ||
      (input.errorMessage !== undefined && (typeof input.errorMessage !== "string" || input.errorMessage.length > 1000))) {
    return { acknowledged: false, reason: "invalid_input" };
  }
  const transition = validateRunnerStateTransition(input.expectedStatus, input.nextStatus);
  if (!transition.valid) return { acknowledged: false, reason: "invalid_transition" };
  if (input.resultCode === "failed" && input.nextStatus !== "failed") {
    return { acknowledged: false, reason: "invalid_transition" };
  }
  if (input.resultCode === "ok" && input.nextStatus === "failed") {
    return { acknowledged: false, reason: "invalid_transition" };
  }

  const rows = await prisma.$queryRaw<{ status: RunnerState }[]>(Prisma.sql`
    UPDATE "RunnerJob"
    SET "status" = ${input.nextStatus},
        "lastError" = ${input.resultCode === "failed" ? (input.errorMessage ?? "Worker reported failure") : null},
        "leaseUntil" = NULL,
        "leaseWorkerId" = NULL,
        "updatedAt" = NOW()
    WHERE "id" = ${input.jobId}
      AND "leaseWorkerId" = ${input.workerId}
      AND "fencingToken" = ${input.fencingToken}
      AND "leaseUntil" > NOW()
      AND "status" = ${input.expectedStatus}
    RETURNING "status"
  `);
  if (rows.length !== 1) return { acknowledged: false, reason: "stale_lease" };
  return { acknowledged: true, status: rows[0].status };
}
