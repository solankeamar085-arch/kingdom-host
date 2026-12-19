import { describe, expect, it, vi } from "vitest";
import { superviseSandboxRequest } from "./sandbox-supervisor";

const request = {
  job: {
    id: "job_12345678", deploymentId: "deploy_12345678", action: "prepare",
    attempt: 1, fencingToken: 4, leaseWorkerId: "KINGDOM01",
    leaseUntil: "2026-12-19T12:00:00.000Z",
  },
  sourceUrl: "https://github.com/example/project",
  pinnedCommitSha: "a".repeat(40),
  runtime: "node",
  policy: {
    cpuMillis: 500, memoryMiB: 256, diskMiB: 512, pidLimit: 64,
    buildTimeoutSeconds: 120, runTimeoutSeconds: 3600, networkMode: "deny_by_default",
  },
};

describe("sandbox supervisor adapter boundary", () => {
  it("fails closed when no isolated adapter is configured", async () => {
    expect(await superviseSandboxRequest({ request }))
      .toEqual({ kind: "rejected", reason: "adapter_missing" });
  });

  it("rejects malformed contract before adapter invocation", async () => {
    const execute = vi.fn();
    expect(await superviseSandboxRequest({ request: { ...request, pinnedCommitSha: "main" }, adapter: { execute } }))
      .toEqual({ kind: "rejected", reason: "invalid_request" });
    expect(execute).not.toHaveBeenCalled();
  });

  it("passes validated request and AbortSignal to injected adapter", async () => {
    const execute = vi.fn().mockResolvedValue({ kind: "completed", exitCode: 0, logBytes: 123 });
    const result = await superviseSandboxRequest({ request, adapter: { execute } });
    expect(result).toEqual({ kind: "finished", result: { kind: "completed", exitCode: 0, logBytes: 123 } });
    expect(execute).toHaveBeenCalledWith(request, expect.any(AbortSignal));
  });

  it("returns cancelled when lease signal is already aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    const execute = vi.fn();
    expect(await superviseSandboxRequest({ request, adapter: { execute }, signal: controller.signal }))
      .toEqual({ kind: "cancelled", reason: "lease_lost" });
    expect(execute).not.toHaveBeenCalled();
  });

  it("normalizes adapter exceptions without leaking internal messages", async () => {
    const execute = vi.fn().mockRejectedValue(new Error("secret path or token"));
    expect(await superviseSandboxRequest({ request, adapter: { execute } }))
      .toEqual({ kind: "finished", result: { kind: "failed", reason: "sandbox_unavailable", logBytes: 0 } });
  });

  it("reports oversized logs as a resource limit and invalid exit codes as runtime failures", async () => {
    expect(await superviseSandboxRequest({
      request, adapter: { execute: async () => ({ kind: "completed", exitCode: 0, logBytes: 70000 }) },
    })).toEqual({ kind: "finished", result: { kind: "failed", reason: "resource_limit", logBytes: 65536 } });
    expect(await superviseSandboxRequest({
      request, adapter: { execute: async () => ({ kind: "completed", exitCode: 999, logBytes: 1 }) },
    })).toEqual({ kind: "finished", result: { kind: "failed", reason: "runtime_failed", logBytes: 0 } });
  });

  it("rejects unknown adapter result fields and failure codes", async () => {
    expect(await superviseSandboxRequest({
      request, adapter: { execute: async () => ({ kind: "completed", exitCode: 0, logBytes: 1, secret: "leak" } as never) },
    })).toEqual({ kind: "finished", result: { kind: "failed", reason: "runtime_failed", logBytes: 0 } });
    expect(await superviseSandboxRequest({
      request, adapter: { execute: async () => ({ kind: "failed", reason: "host_escape", logBytes: 1 } as never) },
    })).toEqual({ kind: "finished", result: { kind: "failed", reason: "runtime_failed", logBytes: 0 } });
  });
});
