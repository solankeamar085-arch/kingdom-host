import "server-only";
import { loadWorkerSecret } from "./worker-secret-store";
import { consumeWorkerNonce } from "./consume-worker-nonce";
import type { WorkerRequestAuthDependencies } from "./authenticate-worker-request";

/**
 * Default server-side auth dependencies. Scope authorization deliberately
 * denies every request until a deployment/job ownership resolver is supplied.
 * This fail-closed default prevents valid HMACs from authorizing arbitrary jobs.
 */
export const workerAuthDependencies: WorkerRequestAuthDependencies = {
  loadSecret: async (workerId) => loadWorkerSecret(workerId),
  authorizeScope: async () => false,
  consumeNonce: async (input) => consumeWorkerNonce(input),
};

/** Create a dependency bundle only when a trusted scope resolver is provided. */
export function createWorkerAuthDependencies(
  authorizeScope: WorkerRequestAuthDependencies["authorizeScope"],
): WorkerRequestAuthDependencies {
  if (typeof authorizeScope !== "function") throw new Error("A trusted worker scope resolver is required.");
  return {
    loadSecret: async (workerId) => loadWorkerSecret(workerId),
    authorizeScope,
    consumeNonce: async (input) => consumeWorkerNonce(input),
  };
}
