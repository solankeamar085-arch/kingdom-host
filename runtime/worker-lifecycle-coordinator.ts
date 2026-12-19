import type { WorkerBootstrapConfig } from "./worker-bootstrap-config";
import { claimOneWorkerJob, type WorkerClaimResult } from "./worker-claim-client";
import { sendWorkerAcknowledgement, type WorkerAckRequest, type WorkerAckClientResult } from "./worker-ack-client";
import type { ClaimedWorkerJob } from "./worker-claim-response";
import type { RunnerState } from "./runner-state-transition";
import { runWithWorkerLease, type LeaseGuardedExecutionResult } from "./run-with-worker-lease";
import type { WorkerLeaseHeartbeatDependencies } from "./worker-lease-heartbeat-loop";
import { renewWorkerHeartbeat, type WorkerHeartbeatResult } from "./worker-heartbeat-client";

export type WorkerLifecycleResult =
  | { kind: "empty_queue" }
  | { kind: "claim_rejected"; reason: string }
  | { kind: "acknowledged"; jobId: string; status: RunnerState }
  | { kind: "ack_rejected"; jobId: string; reason: string }
  | { kind: "lease_lost"; jobId: string; reason: string }
  | { kind: "aborted"; jobId: string };

export type WorkerLifecycleDependencies = {
  claim: (config: WorkerBootstrapConfig) => Promise<WorkerClaimResult>;
  handleMetadata: (job: ClaimedWorkerJob, signal: AbortSignal) => Promise<{ nextStatus: RunnerState; resultCode: "ok" | "failed"; errorMessage?: string }>;
  acknowledge: (config: WorkerBootstrapConfig, ack: WorkerAckRequest) => Promise<WorkerAckClientResult>;
  heartbeat: (config: WorkerBootstrapConfig, job: ClaimedWorkerJob) => Promise<WorkerHeartbeatResult>;
  heartbeatLoop: Partial<WorkerLeaseHeartbeatDependencies>;
};

/** Injected handler must dispatch only to a hardened sandbox executor and honor AbortSignal. */
export async function processOneWorkerLifecycle(input: {
  config: WorkerBootstrapConfig;
  signal?: AbortSignal;
  dependencies?: Partial<WorkerLifecycleDependencies>;
}): Promise<WorkerLifecycleResult> {
  const dependencies: WorkerLifecycleDependencies = {
    claim: (config) => claimOneWorkerJob({ workerId: config.workerId, controlPlaneUrl: config.controlPlaneUrl, sharedSecret: config.sharedSecret }),
    heartbeat: (config, job) => renewWorkerHeartbeat({
      controlPlaneUrl: config.controlPlaneUrl, workerId: config.workerId, sharedSecret: config.sharedSecret,
      jobId: job.id, fencingToken: job.fencingToken, leaseSeconds: 60,
    }),
    heartbeatLoop: {},
    handleMetadata: async () => ({ nextStatus: "failed", resultCode: "failed", errorMessage: "No isolated executor configured." }),
    acknowledge: (config, ack) => sendWorkerAcknowledgement({
      controlPlaneUrl: config.controlPlaneUrl, workerId: config.workerId, sharedSecret: config.sharedSecret, ack,
    }),
    ...input.dependencies,
  };

  let claim: WorkerClaimResult;
  try { claim = await dependencies.claim(input.config); }
  catch { return { kind: "claim_rejected", reason: "claim_dependency_failed" }; }
  if (claim.kind === "empty") return { kind: "empty_queue" };
  if (claim.kind === "rejected") return { kind: "claim_rejected", reason: claim.reason };
  if (input.signal?.aborted) return { kind: "aborted", jobId: claim.job.id };

  const heartbeatDependencies: WorkerLeaseHeartbeatDependencies = {
    ...dependencies.heartbeatLoop,
    renew: dependencies.heartbeatLoop.renew ?? (async () => dependencies.heartbeat(input.config, claim.job)),
    sleep: dependencies.heartbeatLoop.sleep ?? ((milliseconds, signal) => new Promise((resolve, reject) => {
      if (signal?.aborted) return reject(new Error("Heartbeat loop aborted."));
      const timer = setTimeout(resolve, milliseconds);
      signal?.addEventListener("abort", () => {
        clearTimeout(timer);
        reject(new Error("Heartbeat loop aborted."));
      }, { once: true });
    })),
  };

  let outcome: LeaseGuardedExecutionResult<Awaited<ReturnType<WorkerLifecycleDependencies["handleMetadata"]>>>;
  try {
    outcome = await runWithWorkerLease({
      config: input.config, job: claim.job, signal: input.signal,
      heartbeatDependencies,
      execute: (signal) => dependencies.handleMetadata(claim.job, signal),
    });
  } catch {
    outcome = { kind: "completed", value: { nextStatus: "failed", resultCode: "failed", errorMessage: "Job handler failed." } };
  }
  if (outcome.kind === "lease_lost") return { kind: "lease_lost", jobId: claim.job.id, reason: outcome.reason };
  if (outcome.kind === "aborted") return { kind: "aborted", jobId: claim.job.id };

  const ack: WorkerAckRequest = {
    jobId: claim.job.id, fencingToken: claim.job.fencingToken, expectedStatus: "preparing",
    nextStatus: outcome.value.nextStatus, resultCode: outcome.value.resultCode,
    ...(outcome.value.errorMessage ? { errorMessage: outcome.value.errorMessage.slice(0, 1000) } : {}),
  };
  let result: WorkerAckClientResult;
  try { result = await dependencies.acknowledge(input.config, ack); }
  catch { return { kind: "ack_rejected", jobId: claim.job.id, reason: "ack_dependency_failed" }; }
  if (result.kind === "rejected") return { kind: "ack_rejected", jobId: claim.job.id, reason: result.reason };
  return { kind: "acknowledged", jobId: claim.job.id, status: result.status };
}
