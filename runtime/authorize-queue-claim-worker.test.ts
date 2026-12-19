import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ findUnique: vi.fn() }));
vi.mock("../lib/prisma", () => ({
  prisma: { workerRegistry: { findUnique: mocks.findUnique } },
}));

import { authorizeQueueClaimWorker } from "./authorize-queue-claim-worker";

describe("authorizeQueueClaimWorker", () => {
  beforeEach(() => mocks.findUnique.mockReset());

  it("allows only enabled registry workers with explicit claim permission", async () => {
    mocks.findUnique.mockResolvedValue({ enabled: true, canClaimJobs: true });
    await expect(authorizeQueueClaimWorker({
      workerId: "KINGDOM_WORKER_01", method: "POST", path: "/internal/worker/claim",
    })).resolves.toBe(true);
    expect(mocks.findUnique).toHaveBeenCalledWith({
      where: { id: "KINGDOM_WORKER_01" },
      select: { enabled: true, canClaimJobs: true },
    });
  });

  it.each([
    { enabled: false, canClaimJobs: true },
    { enabled: true, canClaimJobs: false },
    { enabled: false, canClaimJobs: false },
  ])("denies disabled or unprivileged worker: %o", async (record) => {
    mocks.findUnique.mockResolvedValue(record);
    await expect(authorizeQueueClaimWorker({
      workerId: "KINGDOM_WORKER_01", method: "POST", path: "/internal/worker/claim",
    })).resolves.toBe(false);
  });

  it("denies missing workers and database failures", async () => {
    mocks.findUnique.mockResolvedValue(null);
    await expect(authorizeQueueClaimWorker({
      workerId: "KINGDOM_WORKER_01", method: "POST", path: "/internal/worker/claim",
    })).resolves.toBe(false);
    // A synchronous mock throw exercises the same try/await/catch fail-closed path
    // without Vitest reporting an unhandled rejected mock promise.
    mocks.findUnique.mockImplementationOnce(() => {
      throw new Error("database unavailable");
    });
    await expect(authorizeQueueClaimWorker({
      workerId: "KINGDOM_WORKER_01", method: "POST", path: "/internal/worker/claim",
    })).resolves.toBe(false);
  });

  it.each([
    { workerId: "bad", method: "POST", path: "/internal/worker/claim" },
    { workerId: "KINGDOM_WORKER_01", method: "GET", path: "/internal/worker/claim" },
    { workerId: "KINGDOM_WORKER_01", method: "POST", path: "/internal/worker/other" },
  ])("rejects invalid request scope before DB access: %o", async (input) => {
    await expect(authorizeQueueClaimWorker(input)).resolves.toBe(false);
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });
});
