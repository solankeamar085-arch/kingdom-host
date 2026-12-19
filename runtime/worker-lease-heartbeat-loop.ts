import type { WorkerBootstrapConfig } from "./worker-bootstrap-config";
import { renewWorkerHeartbeat, type WorkerHeartbeatResult } from "./worker-heartbeat-client";

export type WorkerLeaseHeartbeatEvent =
  | { kind: "lease_renewed"; leaseUntil: string }
  | { kind: "lease_lost"; reason: string }
  | { kind: "aborted" };

export type WorkerLeaseHeartbeatDependencies = {
  renew: (input: {
    config: WorkerBootstrapConfig;
    jobId: string;
    fencingToken: number;
    leaseSeconds: number;
  }) => Promise<WorkerHeartbeatResult>;
  sleep: (milliseconds: number, signal?: AbortSignal) => Promise<void>;
  onEvent?: (event: WorkerLeaseHeartbeatEvent) => void;
};

/**
 * Bounded lease heartbeat supervisor. It only renews a database lease;
 * it does not start, stop, or execute project code.
 */
export async function runWorkerLeaseHeartbeat(input: {
  config: WorkerBootstrapConfig;
  jobId: string;
  fencingToken: number;
  leaseSeconds?: number;
  intervalMs?: number;
  maxRenewals: number;
  signal?: AbortSignal;
  dependencies?: Partial<WorkerLeaseHeartbeatDependencies>;
}): Promise<{ renewals: number; stoppedBy: "max_renewals" | "lease_lost" | "aborted" }> {
  const leaseSeconds = input.leaseSeconds ?? 60;
  const intervalMs = input.intervalMs ?? Math.max(1000, Math.floor((leaseSeconds * 1000) / 3));
  if (!/^[a-zA-Z0-9_-]{8,100}$/.test(input.jobId) ||
      !Number.isSafeInteger(input.fencingToken) || input.fencingToken < 1 ||
      !Number.isSafeInteger(leaseSeconds) || leaseSeconds < 15 || leaseSeconds > 120 ||
      !Number.isSafeInteger(intervalMs) || intervalMs < 1000 || intervalMs >= leaseSeconds * 1000 ||
      !Number.isSafeInteger(input.maxRenewals) || input.maxRenewals < 1 || input.maxRenewals > 10000) {
    throw new Error("Invalid heartbeat supervisor configuration.");
  }

  const dependencies: WorkerLeaseHeartbeatDependencies = {
    renew: ({ config, jobId, fencingToken, leaseSeconds }) => renewWorkerHeartbeat({
      controlPlaneUrl: config.controlPlaneUrl,
      workerId: config.workerId,
      sharedSecret: config.sharedSecret,
      jobId,
      fencingToken,
      leaseSeconds,
    }),
    sleep: (milliseconds, signal) => new Promise((resolve, reject) => {
      if (signal?.aborted) return reject(new Error("Heartbeat loop aborted."));
      const timer = setTimeout(resolve, milliseconds);
      signal?.addEventListener("abort", () => {
        clearTimeout(timer);
        reject(new Error("Heartbeat loop aborted."));
      }, { once: true });
    }),
    ...input.dependencies,
  };

  let renewals = 0;
  while (renewals < input.maxRenewals) {
    if (input.signal?.aborted) {
      dependencies.onEvent?.({ kind: "aborted" });
      return { renewals, stoppedBy: "aborted" };
    }
    let result: WorkerHeartbeatResult;
    try {
      result = await dependencies.renew({
        config: input.config,
        jobId: input.jobId,
        fencingToken: input.fencingToken,
        leaseSeconds,
      });
    } catch {
      result = { kind: "rejected", reason: "network_error" };
    }
    renewals += 1;
    if (result.kind === "rejected") {
      dependencies.onEvent?.({ kind: "lease_lost", reason: result.reason });
      return { renewals, stoppedBy: "lease_lost" };
    }
    dependencies.onEvent?.({ kind: "lease_renewed", leaseUntil: result.leaseUntil });
    if (renewals < input.maxRenewals) {
      try {
        await dependencies.sleep(intervalMs, input.signal);
      } catch {
        dependencies.onEvent?.({ kind: "aborted" });
        return { renewals, stoppedBy: "aborted" };
      }
    }
  }
  return { renewals, stoppedBy: "max_renewals" };
}
