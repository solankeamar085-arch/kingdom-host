/**
 * Strict authentication envelope for internal worker-to-control-plane calls.
 * This validates shape/timestamp only; cryptographic MAC verification and
 * replay storage must happen before any worker operation is invoked.
 */
export type WorkerAuthEnvelope = {
  workerId: string;
  timestamp: string;
  nonce: string;
  signature: string;
};

export type WorkerAuthEnvelopeResult =
  | { valid: true; envelope: WorkerAuthEnvelope }
  | { valid: false; reason: string };

const ID = /^[a-zA-Z0-9_-]{8,100}$/;
const NONCE = /^[a-fA-F0-9]{32,128}$/;
const SIGNATURE = /^[a-fA-F0-9]{64,128}$/;

export function validateWorkerAuthEnvelope(input: unknown, nowMs = Date.now()): WorkerAuthEnvelopeResult {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { valid: false, reason: "Authentication envelope must be an object." };
  }
  const value = input as Record<string, unknown>;
  const allowed = ["workerId", "timestamp", "nonce", "signature"];
  if (Object.keys(value).some((key) => !allowed.includes(key)) || Object.keys(value).length !== 4) {
    return { valid: false, reason: "Unexpected or missing authentication fields." };
  }
  if (typeof value.workerId !== "string" || !ID.test(value.workerId) ||
      typeof value.nonce !== "string" || !NONCE.test(value.nonce) ||
      typeof value.signature !== "string" || !SIGNATURE.test(value.signature) ||
      typeof value.timestamp !== "string") {
    return { valid: false, reason: "Invalid authentication envelope fields." };
  }
  const parsed = Date.parse(value.timestamp);
  if (!Number.isFinite(parsed) || new Date(parsed).toISOString() !== value.timestamp) {
    return { valid: false, reason: "Timestamp must be canonical ISO 8601 UTC." };
  }
  if (Math.abs(nowMs - parsed) > 60_000) {
    return { valid: false, reason: "Authentication timestamp outside allowed window." };
  }
  return { valid: true, envelope: value as WorkerAuthEnvelope };
}
