/**
 * KINGDOM HOST — safe runner job/deployment state transition policy.
 *
 * This pure helper only validates proposed state changes. It does not update the
 * database, authorize a worker, claim a lease, or launch/stop a process.
 * The caller must enforce these rules atomically in a transaction/CAS.
 */

export const RUNNER_STATES = [
  "queued",
  "preparing",
  "ready",
  "starting",
  "running",
  "stopping",
  "stopped",
  "failed",
  "cancelled",
] as const;

export type RunnerState = (typeof RUNNER_STATES)[number];

const ALLOWED_TRANSITIONS: Record<RunnerState, readonly RunnerState[]> = {
  queued: ["preparing", "failed", "cancelled"],
  preparing: ["ready", "failed", "cancelled"],
  ready: ["starting", "failed", "cancelled"],
  starting: ["running", "failed"],
  running: ["stopping", "failed"],
  stopping: ["stopped", "failed"],
  stopped: ["starting", "cancelled"],
  failed: ["queued", "cancelled"],
  cancelled: [],
};

export type StateTransitionValidation =
  | { valid: true }
  | { valid: false; reason: string };

export function isRunnerState(value: unknown): value is RunnerState {
  return typeof value === "string" && RUNNER_STATES.includes(value as RunnerState);
}

export function validateRunnerStateTransition(
  current: unknown,
  next: unknown,
): StateTransitionValidation {
  if (!isRunnerState(current) || !isRunnerState(next)) {
    return { valid: false, reason: "Unknown runner state." };
  }

  if (current === next) {
    return { valid: true };
  }

  if (!ALLOWED_TRANSITIONS[current].includes(next)) {
    return {
      valid: false,
      reason: `Transition from ${current} to ${next} is not allowed.`,
    };
  }

  return { valid: true };
}
