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
 * Claim route is provisioned-worker-only and must use a separate bounded
 * queue claim policy; heartbeat/ack require an existing worker-owned lease.
 */
export async function authorizeWorkerJobScope(input: WorkerScopeRequest): Promise<boolean> {
  if (!/^[A-Z0-9_]{8,80}$/.test(input.workerId) ||
      !METHODS.has(input.method.toUpperCase()) ||
      !INTERNAL_WORKER_PATHS.has(input.path) ||
      !/^[a-zA-Z0-9_-]{8,100}$/.test(input.jobId)) return false;

  if (input.path === "/internal/worker/claim") {
    // Claiming a job does not target a deployment supplied by the caller.
    return input.deploymentId === undefined && input.action === undefined;
  }

  if (input.deploymentId && !/^[a-zA-Z0-9_-]{8,100}$/.test(input.deploymentId)) return false;
  if (input.action && !ACTIONS.has(input.action)) return false;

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
}
