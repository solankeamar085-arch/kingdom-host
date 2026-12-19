/**
 * Server-side runner state transition using a database compare-and-set.
 *
 * This updates one RunnerJob row only if its status still equals expectedStatus.
 * Concurrent/stale callers receive conflict instead of overwriting newer state.
 * The lifecycle policy is checked before issuing the UPDATE.
 */
import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { isRunnerState, validateRunnerStateTransition, type RunnerState } from "./runner-state-transition";

export type RunnerJobCasResult =
  | { ok: true; status: RunnerState }
  | { ok: false; reason: "invalid_state" | "invalid_transition" | "conflict" | "not_found" };

export async function compareAndSetRunnerJobStatus(input: {
  jobId: string;
  expectedStatus: RunnerState;
  nextStatus: RunnerState;
}): Promise<RunnerJobCasResult> {
  if (!input.jobId || !isRunnerState(input.expectedStatus) || !isRunnerState(input.nextStatus)) {
    return { ok: false, reason: "invalid_state" };
  }
  const policy = validateRunnerStateTransition(input.expectedStatus, input.nextStatus);
  if (!policy.valid) return { ok: false, reason: "invalid_transition" };

  try {
    const changed = await prisma.runnerJob.updateMany({
      where: { id: input.jobId, status: input.expectedStatus },
      data: { status: input.nextStatus, updatedAt: new Date() },
    });
    if (changed.count === 1) return { ok: true, status: input.nextStatus };
    const exists = await prisma.runnerJob.findUnique({ where: { id: input.jobId }, select: { id: true } });
    return exists ? { ok: false, reason: "conflict" } : { ok: false, reason: "not_found" };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      // Fail closed: callers can retry/reconcile; do not silently claim a transition.
      return { ok: false, reason: "conflict" };
    }
    throw error;
  }
}
