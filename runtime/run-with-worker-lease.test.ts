import { describe, expect, it, vi } from "vitest";
import { runWithWorkerLease } from "./run-with-worker-lease";
import type { WorkerBootstrapConfig } from "./worker-bootstrap-config";

const config = {
  workerId: "worker_12345678",
  controlPlaneUrl: "https://control.example.test",
  sharedSecret: "secret-secret-secret-secret-secret",
} as WorkerBootstrapConfig;
const job = { id: "job_12345678", fencingToken: 4 };

describe("runWithWorkerLease", () => {
  it("runs task and stops heartbeat when task completes", async () => {
    const renew = vi.fn().mockResolvedValue({ kind: "renewed", leaseUntil: "2030-01-01T00:00:00.000Z" });
    const result = await runWithWorkerLease({
      config, job, execute: async () => "ok",
      heartbeatDependencies: { renew, sleep: async (_ms, signal) => new Promise<void>((_resolve, reject) => signal?.addEventListener("abort", () => reject(new Error("aborted")), { once: true })) },
    });
    expect(result).toEqual({ kind: "completed", value: "ok" });
    expect(renew).toHaveBeenCalledTimes(1);
  });

  it("aborts task and returns lease_lost when renewal is rejected", async () => {
    let observedAbort = false;
    const renew = vi.fn()
      .mockResolvedValueOnce({ kind: "renewed", leaseUntil: "2030-01-01T00:00:00.000Z" })
      .mockResolvedValueOnce({ kind: "rejected", reason: "lease_conflict" });
    const result = await runWithWorkerLease({
      config, job,
      execute: async (signal) => new Promise<string>((resolve) => {
        signal.addEventListener("abort", () => { observedAbort = true; resolve("cancelled"); }, { once: true });
      }),
      heartbeatDependencies: {
        renew,
        sleep: async (ms, signal) => new Promise<void>((resolve, reject) => {
          const timer = setTimeout(resolve, ms);
          signal?.addEventListener("abort", () => { clearTimeout(timer); reject(new Error("aborted")); }, { once: true });
        }),
      },
    });
    expect(observedAbort).toBe(true);
    expect(result).toEqual({ kind: "lease_lost", reason: "lease_conflict" });
  });

  it("honors an already aborted caller signal", async () => {
    const controller = new AbortController();
    controller.abort();
    const execute = vi.fn();
    expect(await runWithWorkerLease({ config, job, execute, signal: controller.signal }))
      .toEqual({ kind: "aborted" });
    expect(execute).not.toHaveBeenCalled();
  });
});
