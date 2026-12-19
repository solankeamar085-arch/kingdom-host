import "server-only";
import { prisma } from "../lib/prisma";

const INTERNAL_WORKER_PATHS = new Set([
  "/internal/worker/claim",
  "/internal/worker/heartbeat",
  "/internal/worker/ack",
]);
const METHODS = new Set(["POST"]);
const ACTIONS = new Set(["prepare", "start", "stop", "restart"]);

export type WorkerScopeRequest = {
  workerId: string;
  method: string;
  path: string;
  jobId: string;
  deploymentId?: string;
  action?: string;
};

/**
 * DB-backed worker scope check for job-specific routes.
 * Claim is intentionally fail-closed until a persisted worker-to-queue assignment
 * policy exists. A valid HMAC proves worker identity, not permission to claim
 * arbitrary job IDs. Heartbeat/ack require an existing worker-owned lease.
 */
export async function authorizeWorkerJobScope(input: WorkerScopeRequest): Promise<boolean> {
  if (!/^[A-Z0-9_]{8,80}$/.test(input.workerId) ||
      !METHODS.has(input.method.toUpperCase()) ||
      !INTERNAL_WORKER_PATHS.has(input.path) ||
      !/^[a-zA-Z0-9_-]{8,100}$/.test(input.jobId)) return false;

  // No worker assignment/queue policy is currently stored in the database.
  // Deny claims rather than treating a caller-supplied job ID as authorization.
  if (input.path === "/internal/worker/claim") {
    return false;
  }

  if (input.deploymentId && !/^[a-zA-Z0-9_-]{8,100}$/.test(input.deploymentId)) return false;
  if (input.action && !ACTIONS.has(input.action)) return false;

  try {
    const job = await prisma.runnerJob.findUnique({
      where: { id: input.jobId },
      select: {
        id: true,
        deploymentId: true,
        action: true,
        status: true,
        leaseWorkerId: true,
        leaseUntil: true,
      },
    });
    if (!job || job.leaseWorkerId !== input.workerId || !job.leaseUntil || job.leaseUntil <= new Date()) {
      return false;
    }
    if (input.deploymentId && input.deploymentId !== job.deploymentId) return false;
    if (input.action && input.action !== job.action) return false;

    if (input.path === "/internal/worker/heartbeat") {
      return ["preparing", "ready", "starting", "running", "stopping"].includes(job.status);
    }
    if (input.path === "/internal/worker/ack") {
      return ["ready", "running", "stopped", "failed"].includes(job.status);
    }
    return false;
  } catch {
    // Database outages must deny worker scope rather than bubbling into a
    // permissive fallback or making authorization appear successful.
    return false;
  }
}
