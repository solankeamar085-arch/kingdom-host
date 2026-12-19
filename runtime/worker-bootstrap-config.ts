/**
 * Validates operator-provisioned worker bootstrap settings.
 * This is configuration validation only: it does not connect, claim jobs,
 * download sources, create sandboxes, or execute member code.
 */

const WORKER_ID_PATTERN = /^[A-Z0-9_]{8,80}$/;
const MIN_SECRET_LENGTH = 32;

export type WorkerBootstrapConfig = {
  workerId: string;
  controlPlaneUrl: URL;
  sharedSecret: string;
  concurrency: number;
  pollIntervalMs: number;
};

export type WorkerBootstrapInput = {
  workerId?: string;
  controlPlaneUrl?: string;
  sharedSecret?: string;
  concurrency?: string;
  pollIntervalMs?: string;
};

export function parseWorkerBootstrapConfig(
  input: WorkerBootstrapInput,
): WorkerBootstrapConfig {
  const workerId = input.workerId?.trim() ?? "";
  if (!WORKER_ID_PATTERN.test(workerId)) {
    throw new Error("WORKER_ID must be 8–80 uppercase letters, digits, or underscores.");
  }

  let controlPlaneUrl: URL;
  try {
    controlPlaneUrl = new URL(input.controlPlaneUrl ?? "");
  } catch {
    throw new Error("CONTROL_PLANE_URL must be a valid HTTPS URL.");
  }
  if (controlPlaneUrl.protocol !== "https:" || controlPlaneUrl.username || controlPlaneUrl.password) {
    throw new Error("CONTROL_PLANE_URL must use HTTPS and contain no embedded credentials.");
  }

  const sharedSecret = input.sharedSecret ?? "";
  if (sharedSecret.length < MIN_SECRET_LENGTH) {
    throw new Error("WORKER_SECRET must contain at least 32 characters.");
  }

  const concurrency = Number(input.concurrency ?? "1");
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 4) {
    throw new Error("WORKER_CONCURRENCY must be an integer from 1 to 4.");
  }

  const pollIntervalMs = Number(input.pollIntervalMs ?? "5000");
  if (!Number.isInteger(pollIntervalMs) || pollIntervalMs < 1000 || pollIntervalMs > 30000) {
    throw new Error("WORKER_POLL_INTERVAL_MS must be an integer from 1000 to 30000.");
  }

  return { workerId, controlPlaneUrl, sharedSecret, concurrency, pollIntervalMs };
}

/** Reads environment values but never logs or returns the secret in an error. */
export function readWorkerBootstrapConfig(
  env: Record<string, string | undefined>,
): WorkerBootstrapConfig {
  return parseWorkerBootstrapConfig({
    workerId: env.WORKER_ID,
    controlPlaneUrl: env.CONTROL_PLANE_URL,
    sharedSecret: env.WORKER_SECRET,
    concurrency: env.WORKER_CONCURRENCY,
    pollIntervalMs: env.WORKER_POLL_INTERVAL_MS,
  });
}
