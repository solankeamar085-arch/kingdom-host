/**
 * Contract for a future isolated sandbox adapter.
 *
 * This module validates metadata and resource policy only. It does not fetch
 * source, spawn processes, create containers, or execute member code.
 */
import type { ClaimedWorkerJob } from "./worker-claim-response";

export type SandboxResourcePolicy = {
  cpuMillis: number;
  memoryMiB: number;
  diskMiB: number;
  pidLimit: number;
  buildTimeoutSeconds: number;
  runTimeoutSeconds: number;
  networkMode: "deny_by_default";
};

export type SandboxExecutionRequest = {
  job: ClaimedWorkerJob;
  sourceUrl: string;
  pinnedCommitSha: string;
  runtime: "node";
  policy: SandboxResourcePolicy;
};

export type SandboxContractValidation =
  | { ok: true; request: SandboxExecutionRequest }
  | { ok: false; reason: "invalid_shape" | "invalid_job" | "invalid_source" | "invalid_revision" | "invalid_policy" };

const EXACT_REQUEST_KEYS = ["job", "sourceUrl", "pinnedCommitSha", "runtime", "policy"];
const EXACT_POLICY_KEYS = ["cpuMillis", "memoryMiB", "diskMiB", "pidLimit", "buildTimeoutSeconds", "runTimeoutSeconds", "networkMode"];
const ID = /^[a-zA-Z0-9_-]{8,100}$/;
const SHA = /^[a-f0-9]{40}$/;
const WORKER = /^[A-Z0-9_]{8,80}$/;
const ACTIONS = new Set(["prepare", "start", "stop", "restart"]);

function exactKeys(value: Record<string, unknown>, keys: string[]): boolean {
  return Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));
}

/**
 * Validate a future sandbox request with conservative, hard upper bounds.
 * Values outside this policy are rejected; this is not a substitute for
 * enforcement by the actual container runtime/cgroups/network supervisor.
 */
export function validateSandboxExecutionRequest(input: unknown): SandboxContractValidation {
  if (!input || typeof input !== "object" || Array.isArray(input))
    return { ok: false, reason: "invalid_shape" };
  const raw = input as Record<string, unknown>;
  if (!exactKeys(raw, EXACT_REQUEST_KEYS)) return { ok: false, reason: "invalid_shape" };

  if (!raw.job || typeof raw.job !== "object" || Array.isArray(raw.job))
    return { ok: false, reason: "invalid_job" };
  const job = raw.job as Record<string, unknown>;
  const jobKeys = ["id", "deploymentId", "action", "attempt", "fencingToken", "leaseWorkerId", "leaseUntil"];
  if (!exactKeys(job, jobKeys) ||
      typeof job.id !== "string" || !ID.test(job.id) ||
      typeof job.deploymentId !== "string" || !ID.test(job.deploymentId) ||
      typeof job.action !== "string" || !ACTIONS.has(job.action) ||
      !Number.isSafeInteger(job.attempt) || (job.attempt as number) < 1 ||
      !Number.isSafeInteger(job.fencingToken) || (job.fencingToken as number) < 1 ||
      typeof job.leaseWorkerId !== "string" || !WORKER.test(job.leaseWorkerId) ||
      typeof job.leaseUntil !== "string" || !Number.isFinite(Date.parse(job.leaseUntil)) ||
      new Date(Date.parse(job.leaseUntil)).toISOString() !== job.leaseUntil)
    return { ok: false, reason: "invalid_job" };

  if (typeof raw.sourceUrl !== "string") return { ok: false, reason: "invalid_source" };
  let source: URL;
  try { source = new URL(raw.sourceUrl); } catch { return { ok: false, reason: "invalid_source" }; }
  if (source.protocol !== "https:" || source.hostname !== "github.com" ||
      source.username || source.password || source.port || source.search || source.hash ||
      !/^\/[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}(?:\.git)?$/.test(source.pathname))
    return { ok: false, reason: "invalid_source" };

  if (typeof raw.pinnedCommitSha !== "string" || !SHA.test(raw.pinnedCommitSha))
    return { ok: false, reason: "invalid_revision" };
  if (raw.runtime !== "node" || !raw.policy || typeof raw.policy !== "object" || Array.isArray(raw.policy))
    return { ok: false, reason: "invalid_policy" };
  const policy = raw.policy as Record<string, unknown>;
  if (!exactKeys(policy, EXACT_POLICY_KEYS) ||
      !Number.isSafeInteger(policy.cpuMillis) || (policy.cpuMillis as number) < 100 || (policy.cpuMillis as number) > 2000 ||
      !Number.isSafeInteger(policy.memoryMiB) || (policy.memoryMiB as number) < 64 || (policy.memoryMiB as number) > 1024 ||
      !Number.isSafeInteger(policy.diskMiB) || (policy.diskMiB as number) < 64 || (policy.diskMiB as number) > 2048 ||
      !Number.isSafeInteger(policy.pidLimit) || (policy.pidLimit as number) < 8 || (policy.pidLimit as number) > 128 ||
      !Number.isSafeInteger(policy.buildTimeoutSeconds) || (policy.buildTimeoutSeconds as number) < 10 || (policy.buildTimeoutSeconds as number) > 600 ||
      !Number.isSafeInteger(policy.runTimeoutSeconds) || (policy.runTimeoutSeconds as number) < 10 || (policy.runTimeoutSeconds as number) > 86400 ||
      policy.networkMode !== "deny_by_default")
    return { ok: false, reason: "invalid_policy" };

  return {
    ok: true,
    request: {
      job: job as unknown as ClaimedWorkerJob,
      sourceUrl: source.toString(),
      pinnedCommitSha: raw.pinnedCommitSha,
      runtime: "node",
      policy: policy as unknown as SandboxResourcePolicy,
    },
  };
}
