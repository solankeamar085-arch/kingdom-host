import { describe, expect, it, vi } from "vitest";
import { processOneWorkerLifecycle } from "./worker-lifecycle-coordinator";
import type { WorkerBootstrapConfig } from "./worker-bootstrap-config";

const config: WorkerBootstrapConfig = {
  workerId: "KINGDOM01",
  controlPlaneUrl: new URL("https://kingdom-host.vercel.app"),
  sharedSecret: "x".repeat(32),
  concurrency: 1,
  pollIntervalMs: 5000,
};
const job = {
  id: "job_12345678", deploymentId: "deploy_12345678", action: "prepare" as const,
  attempt: 1, fencingToken: 4, leaseWorkerId: "KINGDOM01",
  leaseUntil: "2026-12-19T12:00:00.000Z",
};
const heartbeat = () => vi.fn().mockResolvedValue({ kind: "renewed", leaseUntil: job.leaseUntil });

describe("processOneWorkerLifecycle", () => {
  it("returns empty queue without invoking handler or ack", async () => {
    const handleMetadata = vi.fn();
    const acknowledge = vi.fn();
    const result = await processOneWorkerLifecycle({
      config, dependencies: {
        claim: vi.fn().mockResolvedValue({ kind: "empty" }),
        handleMetadata, acknowledge, heartbeat: heartbeat(),
      },
    });
    expect(result).toEqual({ kind: "empty_queue" });
    expect(handleMetadata).not.toHaveBeenCalled();
    expect(acknowledge).not.toHaveBeenCalled();
  });

  it("passes claimed metadata to handler and acknowledges its outcome", async () => {
    const handleMetadata = vi.fn().mockResolvedValue({ nextStatus: "ready", resultCode: "ok" });
    const acknowledge = vi.fn().mockResolvedValue({ kind: "acknowledged", status: "ready" });
    const result = await processOneWorkerLifecycle({
      config, dependencies: {
        claim: vi.fn().mockResolvedValue({ kind: "claimed_metadata_only", job, remainingLeaseMs: 30000 }),
        handleMetadata, acknowledge, heartbeat: heartbeat(),
      },
    });
    expect(handleMetadata).toHaveBeenCalledWith(job, expect.any(AbortSignal));
    expect(acknowledge).toHaveBeenCalledWith(config, expect.objectContaining({
      jobId: job.id, fencingToken: job.fencingToken, expectedStatus: "preparing",
      nextStatus: "ready", resultCode: "ok",
    }));
    expect(result).toEqual({ kind: "acknowledged", jobId: job.id, status: "ready" });
  });

  it("fails safely when handler throws and reports rejected acknowledgement", async () => {
    const acknowledge = vi.fn().mockResolvedValue({ kind: "rejected", reason: "stale_or_rejected" });
    const result = await processOneWorkerLifecycle({
      config, dependencies: {
        claim: vi.fn().mockResolvedValue({ kind: "claimed_metadata_only", job, remainingLeaseMs: 30000 }),
        handleMetadata: vi.fn().mockRejectedValue(new Error("private internal error")),
        acknowledge, heartbeat: heartbeat(),
      },
    });
    expect(acknowledge).toHaveBeenCalledWith(config, expect.objectContaining({
      nextStatus: "failed", resultCode: "failed", errorMessage: "Job handler failed.",
    }));
    expect(result).toEqual({ kind: "ack_rejected", jobId: job.id, reason: "stale_or_rejected" });
  });

  it("does not invoke handler or ack after heartbeat lease loss", async () => {
    const handleMetadata = vi.fn();
    const acknowledge = vi.fn();
    const result = await processOneWorkerLifecycle({
      config, dependencies: {
        claim: vi.fn().mockResolvedValue({ kind: "claimed_metadata_only", job, remainingLeaseMs: 30000 }),
        heartbeat: vi.fn().mockResolvedValue({ kind: "rejected", reason: "stale_lease" }),
        handleMetadata, acknowledge,
      },
    });
    expect(result).toEqual({ kind: "lease_lost", jobId: job.id, reason: "stale_lease" });
    expect(handleMetadata).not.toHaveBeenCalled();
    expect(acknowledge).not.toHaveBeenCalled();
  });

  it("aborts injected handler and skips acknowledgement on continuous lease loss", async () => {
    let handlerAborted = false;
    const acknowledge = vi.fn();
    const renew = vi.fn()
      .mockResolvedValueOnce({ kind: "renewed", leaseUntil: job.leaseUntil })
      .mockResolvedValueOnce({ kind: "rejected", reason: "stale_lease" });
    const result = await processOneWorkerLifecycle({
      config,
      dependencies: {
        claim: vi.fn().mockResolvedValue({ kind: "claimed_metadata_only", job, remainingLeaseMs: 30000 }),
        heartbeat: heartbeat(),
        heartbeatLoop: {
          renew,
          sleep: async () => new Promise<void>((resolve) => setTimeout(resolve, 0)),
        },
        handleMetadata: vi.fn((_job, signal): Promise<{ nextStatus: "failed"; resultCode: "failed"; errorMessage: string }> => new Promise((resolve) => {
          signal.addEventListener("abort", () => {
            handlerAborted = true;
            resolve({ nextStatus: "failed", resultCode: "failed", errorMessage: "cancelled" });
          }, { once: true });
        })),
        acknowledge,
      },
    });
    expect(handlerAborted).toBe(true);
    expect(acknowledge).not.toHaveBeenCalled();
    expect(result).toEqual({ kind: "lease_lost", jobId: job.id, reason: "stale_lease" });
  });
}

  it("fails closed by default when no isolated executor is configured", async () => {
    const acknowledge = vi.fn().mockResolvedValue({ kind: "acknowledged", status: "failed" });
    const result = await processOneWorkerLifecycle({
      config,
      dependencies: {
        claim: vi.fn().mockResolvedValue({ kind: "claimed_metadata_only", job, remainingLeaseMs: 30000 }),
        acknowledge,
        heartbeat: heartbeat(),
      },
    });
    expect(acknowledge).toHaveBeenCalledWith(config, expect.objectContaining({
      nextStatus: "failed",
      resultCode: "failed",
      errorMessage: "No isolated executor configured.",
    }));
    expect(result).toEqual({ kind: "acknowledged", jobId: job.id, status: "failed" });
  });
});
