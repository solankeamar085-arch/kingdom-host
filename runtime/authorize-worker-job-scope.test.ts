import { beforeEach, describe, expect, it, vi } from "vitest";

const { findUnique } = vi.hoisted(() => ({ findUnique: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("../lib/prisma", () => ({
  prisma: { runnerJob: { findUnique } },
}));

import { authorizeWorkerJobScope } from "./authorize-worker-job-scope";

const base = {
  workerId: "WORKER_ALPHA",
  method: "POST",
  path: "/internal/worker/heartbeat",
  jobId: "job_123456",
};

beforeEach(() => {
  findUnique.mockReset();
});

describe("authorizeWorkerJobScope", () => {
  it("fails closed for claims without querying the database", async () => {
    expect(await authorizeWorkerJobScope({ ...base, path: "/internal/worker/claim" })).toBe(false);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("rejects malformed worker, method, route, and job identifiers", async () => {
    expect(await authorizeWorkerJobScope({ ...base, workerId: "bad" })).toBe(false);
    expect(await authorizeWorkerJobScope({ ...base, method: "GET" })).toBe(false);
    expect(await authorizeWorkerJobScope({ ...base, path: "/public/claim" })).toBe(false);
    expect(await authorizeWorkerJobScope({ ...base, jobId: "?" })).toBe(false);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("allows heartbeat only for the worker holding an unexpired lease in a permitted state", async () => {
    findUnique.mockResolvedValue({
      id: base.jobId,
      deploymentId: "deploy_123456",
      action: "start",
      status: "running",
      leaseWorkerId: base.workerId,
      leaseUntil: new Date(Date.now() + 60_000),
    });
    expect(await authorizeWorkerJobScope(base)).toBe(true);
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: base.jobId },
      select: {
        id: true, deploymentId: true, action: true, status: true,
        leaseWorkerId: true, leaseUntil: true,
      },
    });
  });

  it("rejects another worker, expired leases, and disallowed states", async () => {
    findUnique.mockResolvedValue({
      id: base.jobId, deploymentId: "deploy_123456", action: "start",
      status: "queued", leaseWorkerId: "WORKER_OTHER",
      leaseUntil: new Date(Date.now() + 60_000),
    });
    expect(await authorizeWorkerJobScope(base)).toBe(false);

    findUnique.mockResolvedValue({
      id: base.jobId, deploymentId: "deploy_123456", action: "start",
      status: "running", leaseWorkerId: base.workerId,
      leaseUntil: new Date(Date.now() - 1),
    });
    expect(await authorizeWorkerJobScope(base)).toBe(false);
  });

  it("fails closed when the authorization database lookup throws", async () => {
    findUnique.mockRejectedValue(new Error("database unavailable"));
    await expect(authorizeWorkerJobScope(base)).resolves.toBe(false);
  });

  it("rejects deployment/action mismatches and unknown jobs", async () => {
    findUnique.mockResolvedValue({
      id: base.jobId, deploymentId: "deploy_123456", action: "start",
      status: "running", leaseWorkerId: base.workerId,
      leaseUntil: new Date(Date.now() + 60_000),
    });
    expect(await authorizeWorkerJobScope({ ...base, deploymentId: "deploy_other" })).toBe(false);
    expect(await authorizeWorkerJobScope({ ...base, action: "stop" })).toBe(false);
    findUnique.mockResolvedValue(null);
    expect(await authorizeWorkerJobScope(base)).toBe(false);
  });
});
