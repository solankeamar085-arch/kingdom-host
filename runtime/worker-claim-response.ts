/**
 * Strict parser for the control-plane's metadata-only queue claim response.
 * Rejects unexpected fields and never accepts source, commands, or secrets.
 */
export type ClaimedWorkerJob = {
  id: string;
  deploymentId: string;
  action: "prepare" | "start" | "stop" | "restart";
  attempt: number;
  fencingToken: number;
  leaseWorkerId: string;
  leaseUntil: string;
};

export type ClaimResponseResult =
  | { ok: true; job: ClaimedWorkerJob }
  | { ok: false; reason: "invalid_json_shape" | "unexpected_fields" | "invalid_job_fields" | "wrong_worker" };

const ID = /^[a-zA-Z0-9_-]{8,100}$/;
const WORKER_ID = /^[A-Z0-9_]{8,80}$/;
const ACTIONS = new Set(["prepare", "start", "stop", "restart"]);
const JOB_KEYS = ["id", "deploymentId", "action", "attempt", "fencingToken", "leaseWorkerId", "leaseUntil"];

export function validateClaimResponse(input: unknown, expectedWorkerId: string): ClaimResponseResult {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, reason: "invalid_json_shape" };
  }
  const outer = input as Record<string, unknown>;
  if (Object.keys(outer).length !== 1 || !Object.prototype.hasOwnProperty.call(outer, "job")) {
    return { ok: false, reason: "unexpected_fields" };
  }
  const raw = outer.job;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, reason: "invalid_json_shape" };
  }
  const job = raw as Record<string, unknown>;
  if (Object.keys(job).some((key) => !JOB_KEYS.includes(key)) || Object.keys(job).length !== JOB_KEYS.length) {
    return { ok: false, reason: "unexpected_fields" };
  }
  if (typeof job.id !== "string" || !ID.test(job.id) ||
      typeof job.deploymentId !== "string" || !ID.test(job.deploymentId) ||
      typeof job.action !== "string" || !ACTIONS.has(job.action) ||
      !Number.isSafeInteger(job.attempt) || (job.attempt as number) < 1 ||
      !Number.isSafeInteger(job.fencingToken) || (job.fencingToken as number) < 1 ||
      typeof job.leaseWorkerId !== "string" || !WORKER_ID.test(job.leaseWorkerId) ||
      typeof job.leaseUntil !== "string" || !Number.isFinite(Date.parse(job.leaseUntil)) ||
      new Date(Date.parse(job.leaseUntil)).toISOString() !== job.leaseUntil) {
    return { ok: false, reason: "invalid_job_fields" };
  }
  if (job.leaseWorkerId !== expectedWorkerId) return { ok: false, reason: "wrong_worker" };
  return {
    ok: true,
    job: {
      id: job.id,
      deploymentId: job.deploymentId,
      action: job.action as ClaimedWorkerJob["action"],
      attempt: job.attempt as number,
      fencingToken: job.fencingToken as number,
      leaseWorkerId: job.leaseWorkerId,
      leaseUntil: job.leaseUntil,
    },
  };
}
