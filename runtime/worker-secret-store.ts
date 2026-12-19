import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

const SECRET_ENV_PREFIX = "KINGDOM_WORKER_SECRET_";
const WORKER_ID = /^[A-Z0-9_]{8,80}$/;

function secretEnvName(workerId: string): string {
  if (!WORKER_ID.test(workerId)) throw new Error("Invalid worker secret identifier.");
  return SECRET_ENV_PREFIX + workerId;
}

/**
 * Reads a worker-specific secret from server environment configuration.
 * Secrets are never accepted from client input or returned to callers.
 * Environment-based storage is suitable for a small initial setup; use a
 * dedicated secret manager and rotation workflow before scaling workers.
 */
export function loadWorkerSecret(workerId: string): string | null {
  const secret = process.env[secretEnvName(workerId)];
  if (!secret || secret.length < 32) return null;
  return secret;
}

/** Generate a cryptographically random one-time secret for an operator to provision. */
export function generateWorkerSecret(): string {
  return randomBytes(32).toString("base64url");
}

/** Stable non-reversible fingerprint for safe operator inventory/logging. */
export function workerSecretFingerprint(secret: string): string {
  if (secret.length < 32) throw new Error("Worker secret must contain at least 32 characters.");
  return createHash("sha256").update(secret, "utf8").digest("hex").slice(0, 16);
}

/** Compare candidate values without timing-sensitive string equality. */
export function workerSecretMatches(expected: string, candidate: string): boolean {
  if (expected.length < 32 || candidate.length !== expected.length) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(candidate, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
