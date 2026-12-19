import type { WorkerBootstrapConfig } from "./worker-bootstrap-config";
import { claimOneWorkerJob, type WorkerClaimResult } from "./worker-claim-client";
import { sendWorkerAcknowledgement, type WorkerAckRequest, type WorkerAckClientResult } from "./worker-ack-client";
import type { ClaimedWorkerJob } from "./worker-claim-response";
import type { RunnerState } from "./runner-state-transition";\nimport { renewWorkerHeartbeat, type WorkerHeartbeatResult } from "./worker-heartbeat-client";

export type WorkerLifecycleResult =
  | { kind: "empty_queue" }
  | { kind: "claim_rejected"; reason: string }
  | { kind: "acknowledged"; jobId: string; status: RunnerState }
  | { kind: "ack_rejected"; jobId: string; reason: string }\n  | { kind: "lease_lost"; jobId: string; reason: string };

export type WorkerLifecycleDependencies = {
  claim: (config: WorkerBootstrapConfig) => Promise<WorkerClaimResult>;
  handleMetadata: (job: ClaimedWorkerJob) => Promise<{ nextStatus: RunnerState; resultCode: "ok" | "failed"; errorMessage?: string }>;
  acknowledge: (config: WorkerBootstrapConfig, ack: WorkerAckRequest) => Promise<WorkerAckClientResult>;\n  heartbeat: (config: WorkerBootstrapConfig, job: ClaimedWorkerJob) => Promise<WorkerHeartbeatResult>;
};

/**
 * One-job lifecycle coordinator. The handler is an explicit injected dependency:
 * this module does not fetch project source or run member code itself.
 */
export async function processOneWorkerLifecycle(input: {
  config: WorkerBootstrapConfig;
  dependencies?: Partial<WorkerLifecycleDependencies>;
}): Promise<WorkerLifecycleResult> {
  const dependencies: WorkerLifecycleDependencies = {
    claim: (config) => claimOneWorkerJob({\n      workerId: config.workerId,\n      controlPlaneUrl: config.controlPlaneUrl,\n      sharedSecret: config.sharedSecret,\n    }),
    heartbeat: (config, job) => renewWorkerHeartbeat({\n      controlPlaneUrl: config.controlPlaneUrl, workerId: config.workerId, sharedSecret: config.sharedSecret,\n      jobId: job.id, fencingToken: job.fencingToken, leaseSeconds: 60,\n    }),\n    handleMetadata: async () => ({ nextStatus: "failed", resultCode: "failed", errorMessage: "No isolated executor configured." }),
    acknowledge: (config, ack) => sendWorkerAcknowledgement({
      controlPlaneUrl: config.controlPlaneUrl,
      workerId: config.workerId,
      sharedSecret: config.sharedSecret,
      ack,
    }),
    ...input.dependencies,
  };

  let claim: WorkerClaimResult;
  try {
    claim = await dependencies.claim(input.config);
  } catch {
    return { kind: "claim_rejected", reason: "claim_dependency_failed" };
  }
  if (claim.kind === "empty") return { kind: "empty_queue" };
  if (claim.kind === "rejected") return { kind: "claim_rejected", reason: claim.reason };

  let heartbeat: WorkerHeartbeatResult;\n  try { heartbeat = await dependencies.heartbeat(input.config, claim.job); }\n  catch { heartbeat = { kind: "rejected", reason: "network_error" }; }\n  if (heartbeat.kind === "rejected") return { kind: "lease_lost", jobId: claim.job.id, reason: heartbeat.reason };\n\n  let outcome: Awaited<ReturnType<WorkerLifecycleDependencies["handleMetadata"]>>;
  try {
    outcome = await dependencies.handleMetadata(claim.job);
  } catch {
    outcome = { nextStatus: "failed", resultCode: "failed", errorMessage: "Job handler failed." };
  }

  const expectedStatus: RunnerState = "preparing";
  const ack: WorkerAckRequest = {
    jobId: claim.job.id,
    fencingToken: claim.job.fencingToken,
    expectedStatus,
    nextStatus: outcome.nextStatus,
    resultCode: outcome.resultCode,
    ...(outcome.errorMessage ? { errorMessage: outcome.errorMessage.slice(0, 1000) } : {}),
  };
  let result: WorkerAckClientResult;
  try {
    result = await dependencies.acknowledge(input.config, ack);
  } catch {
    return { kind: "ack_rejected", jobId: claim.job.id, reason: "ack_dependency_failed" };
  }
  if (result.kind === "rejected") return { kind: "ack_rejected", jobId: claim.job.id, reason: result.reason };
  return { kind: "acknowledged", jobId: claim.job.id, status: result.status };
}
