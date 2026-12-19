import { describe, expect, it, vi, beforeEach } from "vitest";

const { queryRaw } = vi.hoisted(() => ({ queryRaw: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("../lib/prisma", () => ({ prisma: { $queryRaw: queryRaw } }));

import { recoverExpiredWorkerJobs } from "./recover-expired-worker-jobs";

describe("recoverExpiredWorkerJobs", () => {
  beforeEach(() => queryRaw.mockReset());

  it("rejects invalid batch sizes before querying the database", async () => {
    for (const value of [0, -1, 101, 1.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1]) {
      await expect(recoverExpiredWorkerJobs(value)).rejects.toThrow("Recovery batch size");
    }
    expect(queryRaw).not.toHaveBeenCalled();
  });

  it("uses default bounded batch and returns recovered metadata", async () => {
    const recovered = [{
      id: "job_12345678",
      status: "queued",
      attempt: 1,
      fencingToken: 4,
      availableAt: new Date("2026-12-19T00:00:00.000Z"),
    }];
    queryRaw.mockResolvedValueOnce(recovered);

    await expect(recoverExpiredWorkerJobs()).resolves.toEqual({
      recovered,
      scannedLimit: 50,
    });
    expect(queryRaw).toHaveBeenCalledTimes(1);
  });

  it("allows the maximum batch size of 100", async () => {
    queryRaw.mockResolvedValueOnce([]);
    await expect(recoverExpiredWorkerJobs(100)).resolves.toEqual({
      recovered: [],
      scannedLimit: 100,
    });
  });
});
