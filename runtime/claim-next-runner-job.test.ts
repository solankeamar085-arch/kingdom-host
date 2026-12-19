import { beforeEach, describe, expect, it, vi } from "vitest";

const { queryRaw } = vi.hoisted(() => ({ queryRaw: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("../lib/prisma", () => ({ prisma: { $queryRaw: queryRaw } }));
vi.mock("@prisma/client", () => ({
  Prisma: { sql: (strings: TemplateStringsArray, ...values: unknown[]) => ({ strings: [...strings], values }) },
}));

import { claimNextRunnerJob } from "./claim-next-runner-job";

const valid = { authenticatedWorkerId: "WORKER_123456", leaseSeconds: 30 };

beforeEach(() => queryRaw.mockReset());

describe("claimNextRunnerJob", () => {
  it.each([
    { ...valid, authenticatedWorkerId: "worker-lowercase" },
    { ...valid, authenticatedWorkerId: "!" },
    { ...valid, leaseSeconds: 14 },
    { ...valid, leaseSeconds: 121 },
    { ...valid, leaseSeconds: 30.5 },
  ])("rejects invalid worker or lease values without querying DB", async (input) => {
    expect(await claimNextRunnerJob(input)).toEqual({ ok: false, reason: "invalid_input" });
    expect(queryRaw).not.toHaveBeenCalled();
  });

  it("returns empty_queue when no eligible row is claimed", async () => {
    queryRaw.mockResolvedValue([]);
    expect(await claimNextRunnerJob(valid)).toEqual({ ok: false, reason: "empty_queue" });
    expect(queryRaw).toHaveBeenCalledTimes(1);
  });

  it("returns only the minimal lease metadata for one claimed row", async () => {
    const job = {
      id: "job_123456", deploymentId: "deploy_123456", action: "start",
      attempt: 1, fencingToken: 2, leaseWorkerId: valid.authenticatedWorkerId,
      leaseUntil: new Date("2026-12-19T10:00:00.000Z"),
    };
    queryRaw.mockResolvedValue([job]);
    expect(await claimNextRunnerJob(valid)).toEqual({ ok: true, job });
  });

  it("fails closed if the query unexpectedly returns multiple rows", async () => {
    queryRaw.mockResolvedValue([{ id: "one" }, { id: "two" }]);
    await expect(claimNextRunnerJob(valid)).rejects.toThrow("unexpected row count");
  });
});
