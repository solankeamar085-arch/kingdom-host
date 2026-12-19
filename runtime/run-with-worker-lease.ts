import type { WorkerBootstrapConfig } from "./worker-bootstrap-config";
import type { ClaimedWorkerJob } from "./worker-claim-response";
import {
  runWorkerLeaseHeartbeat,
  type WorkerLeaseHeartbeatDependencies,
} from "./worker-lease-heartbeat-loop";

export type LeaseGuardedExecutionResult<T> =
  | { kind: "completed"; value: T }
  | { kind: "lease_lost"; reason: string }
  | { kind: "aborted" };

/**
 * Runs an injected task while renewing its lease in the background.
 * Lease loss aborts the task's signal. The task must honor AbortSignal and
 * the executor must enforce cancellation at the sandbox boundary.
 */
export async function runWithWorkerLease<T>(input: {
  config: WorkerBootstrapConfig;
  job: Pick<ClaimedWorkerJob, "id" | "fencingToken">;
  execute: (signal: AbortSignal) => Promise<T>;
  signal?: AbortSignal;
  heartbeatDependencies?: Partial<WorkerLeaseHeartbeatDependencies>;
  intervalMs?: number;
}): Promise<LeaseGuardedExecutionResult<T>> {
  if (input.signal?.aborted) return { kind: "aborted" };

  const controller = new AbortController();
  const forwardAbort = () => controller.abort();
  input.signal?.addEventListener("abort", forwardAbort, { once: true });

  let leaseLossReason: string | undefined;
  let resolveInitialHeartbeat!: () => void;
  const initialHeartbeat = new Promise<void>((resolve) => { resolveInitialHeartbeat = resolve; });
  let initialHeartbeatSeen = false;
  const heartbeatPromise = runWorkerLeaseHeartbeat({
    config: input.config,
    jobId: input.job.id,
    fencingToken: input.job.fencingToken,
    leaseSeconds: 60,
    intervalMs: input.intervalMs ?? 20_000,
    maxRenewals: 10_000,
    signal: controller.signal,
    dependencies: {
      ...input.heartbeatDependencies,
      onEvent: (event) => {
        input.heartbeatDependencies?.onEvent?.(event);
        if (!initialHeartbeatSeen && (event.kind === "lease_renewed" || event.kind === "lease_lost" || event.kind === "aborted")) {
          initialHeartbeatSeen = true;
          resolveInitialHeartbeat();
        }
        if (event.kind === "lease_lost") {
          leaseLossReason = event.reason;
          controller.abort();
        }
      },
    },
  });

  try {
    await initialHeartbeat;
    if (leaseLossReason) return { kind: "lease_lost", reason: leaseLossReason };
    if (input.signal?.aborted) return { kind: "aborted" };
    const value = await input.execute(controller.signal);
    if (leaseLossReason) return { kind: "lease_lost", reason: leaseLossReason };
    if (input.signal?.aborted) return { kind: "aborted" };
    return { kind: "completed", value };
  } catch {
    if (leaseLossReason) return { kind: "lease_lost", reason: leaseLossReason };
    if (input.signal?.aborted) return { kind: "aborted" };
    throw new Error("Lease-guarded task failed.");
  } finally {
    controller.abort();
    input.signal?.removeEventListener("abort", forwardAbort);
    await heartbeatPromise;
  }
}
