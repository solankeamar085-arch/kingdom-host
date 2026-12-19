import { describe, expect, it, vi, beforeEach } from "vitest";

const { queryRaw } = vi.hoisted(() => ({ queryRaw: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("../lib/prisma", () => ({ prisma: { $queryRaw: queryRaw } }));

import { acknowledgeRunnerJob } from "./acknowledge-runner-job";

const validInput = {
  jobId: "job_12345678",
  workerId: "WORKER_ALPHA",
  fencingToken: 2,
  expectedStatus: "running" as const,
  nextStatus: "stopping" as const,
  resultCode: "ok" as const,
};

describe("acknowledgeRunnerJob", () => {
  beforeEach(() => queryRaw.mockReset());

  it("rejects invalid fields before database access", async () => {
    await expect(acknowledgeRunnerJob({ ...validInput, fencingToken: 0 })).resolves.toEqual({ acknowledged: false, reason: "invalid_input" });
    await expect(acknowledgeRunnerJob({ ...validInput, workerId: "invalid" })).resolves.toEqual({ acknowledged: false, reason: "invalid_input" });
    await expect(acknowledgeRunnerJob({ ...validInput, errorMessage: "e".repeat(1001) })).resolves.toEqual({ acknowledged: false, reason: "invalid_input" });
    expect(queryRaw).not.toHaveBeenCalled();
  });

  it("rejects failed result with non-failed state", async () => {
    await expect(acknowledgeRunnerJob({ ...validInput, resultCode: "failed" })).resolves.toEqual({ acknowledged: false, reason: "invalid_transition" });
    expect(queryRaw).not.toHaveBeenCalled();
  });

  it("rejects success result with failed state", async () => {
    await expect(acknowledgeRunnerJob({ ...validInput, nextStatus: "failed" })).resolves.toEqual({ acknowledged: false, reason: "invalid_transition" });
    expect(queryRaw).not.toHaveBeenCalled();
  });

  it("accepts valid transition when conditional update returns a row", async () => {
    queryRaw.mockResolvedValueOnce([{ status: "stopping" }]);
    await expect(acknowledgeRunnerJob(validInput)).resolves.toEqual({ acknowledged: true, status: "stopped" });
    expect(queryRaw).toHaveBeenCalledTimes(1);
  });

  it("rejects stale lease when conditional update affects no row", async () => {
    queryRaw.mockResolvedValueOnce([]);
    await expect(acknowledgeRunnerJob(validInput)).resolves.toEqual({ acknowledged: false, reason: "stale_lease" });
  });
});
