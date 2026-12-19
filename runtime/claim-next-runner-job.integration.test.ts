import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../lib/prisma";
import { claimNextRunnerJob } from "./claim-next-runner-job";

const integrationEnabled = process.env.RUN_POSTGRES_INTEGRATION === "1";

describe.skipIf(!integrationEnabled)("PostgreSQL queue claim concurrency", () => {
  let userId = "";
  let deploymentId = "";
  const jobIds: string[] = [];

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: { email: `claim-test-${Date.now()}@example.invalid` },
      select: { id: true },
    });
    userId = user.id;
    const deployment = await prisma.deployment.create({
      data: {
        userId,
        name: "claim concurrency integration",
        runtime: "node",
        status: "pending",
        expiresAt: new Date(Date.now() + 60_000),
      },
      select: { id: true },
    });
    deploymentId = deployment.id;
    const created = await prisma.runnerJob.createManyAndReturn({
      data: Array.from({ length: 8 }, (_, i) => ({
        deploymentId,
        action: "start",
        idempotencyKey: `claim-concurrency-${Date.now()}-${i}`,
      })),
      select: { id: true },
    });
    jobIds.push(...created.map((job) => job.id));
  });

  afterAll(async () => {
    if (jobIds.length) await prisma.runnerJob.deleteMany({ where: { id: { in: jobIds } } });
    if (deploymentId) await prisma.deployment.deleteMany({ where: { id: deploymentId } });
    if (userId) await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("gives concurrent workers distinct job leases, never the same queued job", async () => {
    const workerIds = Array.from({ length: 12 }, (_, i) => `INTEGRATION_WORKER_${String(i).padStart(2, "0")}`);
    const results = await Promise.all(workerIds.map((authenticatedWorkerId) =>
      claimNextRunnerJob({ authenticatedWorkerId, leaseSeconds: 30 }),
    ));
    const claimed = results.filter((result) => result.ok).map((result) => result.job);
    const uniqueIds = new Set(claimed.map((job) => job.id));

    expect(claimed).toHaveLength(8);
    expect(uniqueIds.size).toBe(8);
    expect(claimed.every((job) => jobIds.includes(job.id))).toBe(true);
    expect(new Set(claimed.map((job) => job.leaseWorkerId)).size).toBe(8);

    const persisted = await prisma.runnerJob.findMany({
      where: { id: { in: jobIds } },
      select: { id: true, status: true, attempt: true, fencingToken: true, leaseWorkerId: true },
    });
    expect(persisted).toHaveLength(8);
    expect(persisted.every((job) =>
      job.status === "preparing" && job.attempt === 1 && job.fencingToken === 1 && job.leaseWorkerId,
    )).toBe(true);
  });
});
