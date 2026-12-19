/**
 * KINGDOM HOST — preflight for a database compare-and-set state update.
 *
 * This is NOT atomic by itself. Callers must repeat expectedState + expectedVersion
 * in the database UPDATE/transaction predicate and check exactly one row changed.
 * Never use this helper as a substitute for database concurrency control.
 */
import { isRunnerState, validateRunnerStateTransition, type RunnerState } from "./runner-state-transition";

export type AtomicTransitionInput = {
  currentState: unknown;
  expectedState: unknown;
  nextState: unknown;
  currentVersion: unknown;
  expectedVersion: unknown;
};

export type AtomicTransitionPreflight =
  | { valid: true; from: RunnerState; to: RunnerState; nextVersion: number }
  | { valid: false; reason: string };

export function validateAtomicTransitionPreflight(
  input: AtomicTransitionInput,
): AtomicTransitionPreflight {
  if (!isRunnerState(input.currentState) || !isRunnerState(input.expectedState) || !isRunnerState(input.nextState)) {
    return { valid: false, reason: "Unknown runner state." };
  }
  if (input.currentState !== input.expectedState) {
    return { valid: false, reason: "Expected state does not match current state." };
  }
  if (!Number.isSafeInteger(input.currentVersion) || !Number.isSafeInteger(input.expectedVersion) ||
      (input.currentVersion as number) < 0 || (input.expectedVersion as number) < 0) {
    return { valid: false, reason: "State version must be a non-negative safe integer." };
  }
  if (input.currentVersion !== input.expectedVersion) {
    return { valid: false, reason: "Expected version does not match current version." };
  }
  const transition = validateRunnerStateTransition(input.currentState, input.nextState);
  if (!transition.valid) return transition;
  if (input.currentVersion === Number.MAX_SAFE_INTEGER) {
    return { valid: false, reason: "State version cannot be incremented safely." };
  }
  return {
    valid: true,
    from: input.currentState,
    to: input.nextState,
    nextVersion: (input.currentVersion as number) + 1,
  };
}
