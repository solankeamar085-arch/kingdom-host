/**
 * KINGDOM HOST — runner control-plane protocol validation.
 *
 * Safety boundary: validates metadata-only requests. This module never accepts
 * shell commands, build scripts, source archives, environment secrets, or code,
 * and never starts a process. A real worker must independently authenticate,
 * authorize, enforce policy, and validate every message.
 */

export const RUNNER_PROTOCOL_VERSION = 1 as const;
export type RunnerRequestedAction = "prepare" | "start" | "stop" | "restart";

export interface RunnerRequest {
  protocolVersion: typeof RUNNER_PROTOCOL_VERSION;
  deploymentId: string;
  action: RunnerRequestedAction;
  idempotencyKey: string;
  requestedAt: string;
}

export type RunnerRequestValidation =
  | { valid: true; request: RunnerRequest }
  | { valid: false; reason: string };

const UUID_OR_CUID = /^[a-zA-Z0-9_-]{8,80}$/;
const IDEMPOTENCY_KEY = /^[a-zA-Z0-9_-]{16,100}$/;
const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;

/**
 * Validates a strict, short-lived metadata envelope only.
 * The clock is injectable for deterministic tests. This is not authentication:
 * the receiving worker must still verify sender identity and job authorization.
 */
export function validateRunnerRequest(input: unknown, nowMs = Date.now()): RunnerRequestValidation {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { valid: false, reason: "Request must be a JSON object." };
  }

  const value = input as Record<string, unknown>;
  const allowedKeys = ["protocolVersion", "deploymentId", "action", "idempotencyKey", "requestedAt"];
  if (Object.keys(value).some((key) => !allowedKeys.includes(key))) {
    return { valid: false, reason: "Unexpected fields are not allowed in runner requests." };
  }

  if (value.protocolVersion !== RUNNER_PROTOCOL_VERSION) {
    return { valid: false, reason: "Unsupported runner protocol version." };
  }
  if (typeof value.deploymentId !== "string" || !UUID_OR_CUID.test(value.deploymentId)) {
    return { valid: false, reason: "Invalid deployment identifier." };
  }
  if (!["prepare", "start", "stop", "restart"].includes(String(value.action))) {
    return { valid: false, reason: "Unsupported runner action." };
  }
  if (typeof value.idempotencyKey !== "string" || !IDEMPOTENCY_KEY.test(value.idempotencyKey)) {
    return { valid: false, reason: "Invalid idempotency key." };
  }
  if (typeof value.requestedAt !== "string") {
    return { valid: false, reason: "Invalid request timestamp." };
  }

  const requestedAtMs = Date.parse(value.requestedAt);
  if (!Number.isFinite(requestedAtMs) || new Date(requestedAtMs).toISOString() !== value.requestedAt) {
    return { valid: false, reason: "Timestamp must be canonical ISO 8601 UTC." };
  }
  if (Math.abs(nowMs - requestedAtMs) > MAX_CLOCK_SKEW_MS) {
    return { valid: false, reason: "Request timestamp is outside the allowed five-minute window." };
  }

  return {
    valid: true,
    request: {
      protocolVersion: RUNNER_PROTOCOL_VERSION,
      deploymentId: value.deploymentId,
      action: value.action as RunnerRequestedAction,
      idempotencyKey: value.idempotencyKey,
      requestedAt: value.requestedAt,
    },
  };
}
