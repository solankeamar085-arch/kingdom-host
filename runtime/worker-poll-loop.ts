import type { WorkerBootstrapConfig } from "./worker-bootstrap-config";
import { claimOneWorkerJob, type WorkerClaimResult } from "./worker-claim-client";
import type { ClaimedWorkerJob } from "./worker-claim-response";

export type WorkerPollEvent =
  | { kind: "empty_queue" }
  | { kind: "claim_rejected"; reason: string }
  | { kind: "metadata_claim_received"; job: ClaimedWorkerJob; remainingLeaseMs: number };

export type WorkerPollDependencies = {
  claim: (config: WorkerBootstrapConfig) => Promise<WorkerClaimResult>;
  sleep: (milliseconds: number, signal?: AbortSignal) => Promise<void>;
  onEvent?: (event: WorkerPollEvent) => void;
};

/** A bounded, cancellable poll loop. It reports job metadata only and never executes project code. */
export async function runWorkerPollLoop(input: {
  config: WorkerBootstrapConfig;
  signal?: AbortSignal;
  maxPolls: number;
  dependencies?: Partial<WorkerPollDependencies>;
}): Promise<{ polls: number; stoppedBy: "max_polls" | "aborted" }> {
  if (!Number.isSafeInteger(input.maxPolls) || input.maxPolls < 1 || input.maxPolls > 10_000) {
    throw new Error("maxPolls must be an integer from 1 to 10000.");
  }

  const dependencies: WorkerPollDependencies = {
    claim: (config) => claimOneWorkerJob({
      workerId: config.workerId,
      controlPlaneUrl: config.controlPlaneUrl,
      sharedSecret: config.sharedSecret,
    }),
    sleep: (milliseconds, signal) => new Promise((resolve, reject) => {
      if (signal?.aborted) return reject(new Error("Poll loop aborted."));
      const timer = setTimeout(resolve, milliseconds);
      signal?.addEventListener("abort", () => {
        clearTimeout(timer);
        reject(new Error("Poll loop aborted."));
      }, { once: true });
    }),
    ...input.dependencies,
  };

  let polls = 0;
  while (polls < input.maxPolls) {
    if (input.signal?.aborted) return { polls, stoppedBy: "aborted" };
    let result: WorkerClaimResult;
    try {
      result = await dependencies.claim(input.config);
    } catch {
      result = { kind: "rejected", reason: "claim_dependency_failed" };
    }
    polls += 1;

    if (result.kind === "empty") {
      dependencies.onEvent?.({ kind: "empty_queue" });
    } else if (result.kind === "rejected") {
      dependencies.onEvent?.({ kind: "claim_rejected", reason: result.reason });
    } else {
      dependencies.onEvent?.({
        kind: "metadata_claim_received",
        job: result.job,
        remainingLeaseMs: result.remainingLeaseMs,
      });
    }

    if (polls < input.maxPolls && !input.signal?.aborted) {
      try {
        await dependencies.sleep(input.config.pollIntervalMs, input.signal);
      } catch {
        return { polls, stoppedBy: "aborted" };
      }
    }
  }
  return { polls, stoppedBy: input.signal?.aborted ? "aborted" : "max_polls" };
}
