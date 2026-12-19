import { describe, expect, it, vi } from "vitest";
import { runWorkerLeaseHeartbeat } from "./worker-lease-heartbeat-loop";
import type { WorkerBootstrapConfig } from "./worker-bootstrap-config";

const config: WorkerBootstrapConfig = {
  workerId: "KINGDOM01",
  controlPlaneUrl: new URL("https://kingdom-host.vercel.app"),
  sharedSecret: "x".repeat(32),
  concurrency: 1,
  pollIntervalMs: 5000,
};

describe("runWorkerLeaseHeartbeat", () => {
  it("renews a bounded number of times and reports lease expiry", async () => {
    const renew = vi.fn().mockResolvedValue({ kind: "renewed", leaseUntil: "2026-12-19T12:00:00.000Z" });
    const sleep = vi.fn().mockResolvedValue(undefined);
    const onEvent = vi.fn();
    const result = await runWorkerLeaseHeartbeat({
      config, jobId: "job_12345678", fencingToken: 2, maxRenewals: 3,
      dependencies: { renew, sleep, onEvent },
    });
    expect(result).toEqual({ renewals: 3, stoppedBy: "max_renewals" });
    expect(renew).toHaveBeenCalledTimes(3);
    expect(sleep).toHaveBeenCalledTimes(2);
    expect(onEvent).toHaveBeenCalledTimes(3);
  });

  it("stops immediately when the lease is rejected", async () => {
    const renew = vi.fn().mockResolvedValue({ kind: "rejected", reason: "stale_lease" });
    const sleep = vi.fn();
    const result = await runWorkerLeaseHeartbeat({
      config, jobId: "job_12345678", fencingToken: 2, maxRenewals: 4,
      dependencies: { renew, sleep },
    });
    expect(result).toEqual({ renewals: 1, stoppedBy: "lease_lost" });
    expect(sleep).not.toHaveBeenCalled();
  });

  it("rejects unsafe interval and lease settings", async () => {
    await expect(runWorkerLeaseHeartbeat({
      config, jobId: "job_12345678", fencingToken: 2, leaseSeconds: 15,
      intervalMs: 15000, maxRenewals: 1, dependencies: { renew: vi.fn() },
    })).rejects.toThrow("Invalid heartbeat supervisor configuration.");
  });

  it("honors cancellation before renewing", async () => {
    const controller = new AbortController();
    controller.abort();
    const renew = vi.fn();
    const result = await runWorkerLeaseHeartbeat({
      config, jobId: "job_12345678", fencingToken: 2, maxRenewals: 1,
      signal: controller.signal, dependencies: { renew },
    });
    expect(result).toEqual({ renewals: 0, stoppedBy: "aborted" });
    expect(renew).not.toHaveBeenCalled();
  });
});
