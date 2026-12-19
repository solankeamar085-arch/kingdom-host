import { describe, expect, it } from "vitest";
import { validateSandboxExecutionRequest } from "./sandbox-executor-contract";

const valid = {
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

describe("sandbox executor contract", () => {
  it("accepts a bounded metadata-only Node sandbox request", () => {
    expect(validateSandboxExecutionRequest(valid)).toMatchObject({ ok: true });
  });

  it("rejects extra top-level fields such as commands or secrets", () => {
    expect(validateSandboxExecutionRequest({ ...valid, command: "npm start", env: { TOKEN: "x" } }))
      .toEqual({ ok: false, reason: "invalid_shape" });
  });

  it("rejects non-HTTPS and non-GitHub sources", () => {
    expect(validateSandboxExecutionRequest({ ...valid, sourceUrl: "http://github.com/example/project" }))
      .toEqual({ ok: false, reason: "invalid_source" });
    expect(validateSandboxExecutionRequest({ ...valid, sourceUrl: "https://evil.example/project" }))
      .toEqual({ ok: false, reason: "invalid_source" });
  });

  it("rejects floating revisions and unsafe resource/network policies", () => {
    expect(validateSandboxExecutionRequest({ ...valid, pinnedCommitSha: "main" }))
      .toEqual({ ok: false, reason: "invalid_revision" });
    expect(validateSandboxExecutionRequest({ ...valid, policy: { ...valid.policy, memoryMiB: 99999 } }))
      .toEqual({ ok: false, reason: "invalid_policy" });
    expect(validateSandboxExecutionRequest({ ...valid, policy: { ...valid.policy, networkMode: "open" } }))
      .toEqual({ ok: false, reason: "invalid_policy" });
  });

  it("rejects unexpected fields in job metadata", () => {
    expect(validateSandboxExecutionRequest({ ...valid, job: { ...valid.job, sourceCode: "untrusted" } }))
      .toEqual({ ok: false, reason: "invalid_job" });
  });
});
