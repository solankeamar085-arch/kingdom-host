import { beforeEach, describe, expect, it, vi } from "vitest";

const { queryRaw } = vi.hoisted(() => ({ queryRaw: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("../lib/prisma", () => ({ prisma: { $queryRaw: queryRaw } }));
vi.mock("@prisma/client", () => ({
  Prisma: { sql: (strings: TemplateStringsArray, ...values: unknown[]) => ({ strings: [...strings], values }) },
}));

import { claimRunnerJobAtomically } from "./atomic-worker-claim";

const valid = { jobId: "job_123456", authenticatedWorkerId: "WORKER_123456", leaseSeconds: 30 };

beforeEach(() => queryRaw.mockReset());

describe("claimRunnerJobAtomically", () => {
  it.each([
    { ...valid, jobId: "!" },
    { ...valid, authenticatedWorkerId: "!" },
    { ...valid, leaseSeconds: 14 },
    { ...valid, leaseSeconds: 121 },
    { ...valid, leaseSeconds: 30.5 },
  ])("rejects invalid input before database access", async (input) => {
    expect(await claimRunnerJobAtomically(input)).toEqual({ ok: false, reason: "not_claimable" });
    expect(queryRaw).not.toHaveBeenCalled();
  });

  it("returns not_claimable when the conditional update matches no row", async () => {
    queryRaw.mockResolvedValue([]);
    expect(await claimRunnerJobAtomically(valid)).toEqual({ ok: false, reason: "not_claimable" });
    expect(queryRaw).toHaveBeenCalledTimes(1);
  });

  it("returns the lease row only when the atomic update returns exactly one row", async () => {
    const job = {
      id: valid.jobId, deploymentId: "deploy_123456", action: "start",
      attempt: 1, fencingToken: 4, leaseWorkerId: valid.authenticatedWorkerId,
      leaseUntil: new Date("2026-12-19T10:00:00.000Z"),
    };
    queryRaw.mockResolvedValue([job]);
    expect(await claimRunnerJobAtomically(valid)).toEqual({ ok: true, job });
  });
});
