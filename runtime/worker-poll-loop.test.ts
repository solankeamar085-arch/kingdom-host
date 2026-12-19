import { describe, expect, it, vi } from "vitest";
import { runWorkerPollLoop } from "./worker-poll-loop";
import type { WorkerBootstrapConfig } from "./worker-bootstrap-config";

const config: WorkerBootstrapConfig = {
  workerId: "KINGDOM_WORKER_01",
  controlPlaneUrl: new URL("https://kingdom-host.vercel.app"),
  sharedSecret: "secret".repeat(8),
  concurrency: 1,
  pollIntervalMs: 1000,
};

describe("worker poll loop", () => {
  it("runs a bounded number of polls and sleeps between them", async () => {
    const claim = vi.fn()
      .mockResolvedValueOnce({ kind: "empty" })
      .mockResolvedValueOnce({ kind: "rejected", reason: "claim_not_authorized" });
    const sleep = vi.fn(async () => undefined);
    const onEvent = vi.fn();

    await expect(runWorkerPollLoop({
      config, maxPolls: 2, dependencies: { claim, sleep, onEvent },
    })).resolves.toEqual({ polls: 2, stoppedBy: "max_polls" });

    expect(claim).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledTimes(1);
    expect(onEvent).toHaveBeenNthCalledWith(1, { kind: "empty_queue" });
    expect(onEvent).toHaveBeenNthCalledWith(2, { kind: "claim_rejected", reason: "claim_not_authorized" });
  });

  it("stops immediately when signal is already aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    const claim = vi.fn();
    await expect(runWorkerPollLoop({
      config, maxPolls: 3, signal: controller.signal, dependencies: { claim },
    })).resolves.toEqual({ polls: 0, stoppedBy: "aborted" });
    expect(claim).not.toHaveBeenCalled();
  });

  it("emits only validated metadata for a claimed job", async () => {
    const job = {
      id: "job_12345678", deploymentId: "deploy_12345678", action: "prepare" as const,
      attempt: 1, fencingToken: 1, leaseWorkerId: config.workerId,
      leaseUntil: "2026-12-19T08:10:00.000Z",
    };
    const onEvent = vi.fn();
    await runWorkerPollLoop({
      config, maxPolls: 1,
      dependencies: {
        claim: async () => ({ kind: "claimed_metadata_only", job, remainingLeaseMs: 10000 }),
        onEvent,
      },
    });
    expect(onEvent).toHaveBeenCalledWith({
      kind: "metadata_claim_received", job, remainingLeaseMs: 10000,
    });
  });

  it("rejects unbounded poll counts", async () => {
    await expect(runWorkerPollLoop({ config, maxPolls: 0 })).rejects.toThrow("maxPolls");
    await expect(runWorkerPollLoop({ config, maxPolls: 10001 })).rejects.toThrow("maxPolls");
  });
});
