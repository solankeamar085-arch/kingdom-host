/**
 * Lease-fenced worker status acknowledgement.
 * Call only after authenticating the worker service identity. This primitive
 * rejects stale workers using worker ID + fencing generation + DB lease time.
 */
import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { isRunnerState, validateRunnerStateTransition, type RunnerState } from "./runner-state-transition";

export type FencedWorkerAck =
  | { ok: true; status: RunnerState }
  | { ok: false; reason: "invalid_input" | "invalid_transition" | "stale_lease" };

export async function acknowledgeRunnerJobWithFence(input: {
  jobId: string;
  workerId: string;
  fencingToken: number;
  expectedStatus: RunnerState;
  nextStatus: RunnerState;
}): Promise<FencedWorkerAck> {
  if (!/^[a-zA-Z0-9_-]{8,100}$/.test(input.jobId) ||
      !/^[a-zA-Z0-9_-]{8,100}$/.test(input.workerId) ||
      !Number.isSafeInteger(input.fencingToken) || input.fencingToken < 1 ||
      !isRunnerState(input.expectedStatus) || !isRunnerState(input.nextStatus)) {
    return { ok: false, reason: "invalid_input" };
  }
  const transition = validateRunnerStateTransition(input.expectedStatus, input.nextStatus);
  if (!transition.valid) return { ok: false, reason: "invalid_transition" };

  const rows = await prisma.$queryRaw<{ status: string }[]>(Prisma.sql`
    UPDATE "RunnerJob"
    SET "status" = ${input.nextStatus},
        "heartbeatAt" = NOW(),
        "updatedAt" = NOW()
    WHERE "id" = ${input.jobId}
      AND "status" = ${input.expectedStatus}
      AND "leaseWorkerId" = ${input.workerId}
      AND "fencingToken" = ${input.fencingToken}
      AND "leaseUntil" > NOW()
    RETURNING "status"
  `);
  if (rows.length !== 1) return { ok: false, reason: "stale_lease" };
  return { ok: true, status: input.nextStatus };
}
