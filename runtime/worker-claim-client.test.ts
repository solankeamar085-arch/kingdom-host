import { describe, expect, it, vi } from "vitest";
import { claimOneWorkerJob } from "./worker-claim-client";

const input = {
  workerId: "KINGDOM_WORKER_01",
  controlPlaneUrl: new URL("https://kingdom-host.vercel.app"),
  sharedSecret: "a".repeat(40),
  now: new Date("2026-12-19T08:09:50.000Z"),
  nonce: "a".repeat(32),
};

const claimedBody = {
  job: {
    id: "job_12345678",
    deploymentId: "deploy_12345678",
    action: "prepare",
    attempt: 1,
    fencingToken: 2,
    leaseWorkerId: "KINGDOM_WORKER_01",
    leaseUntil: "2026-12-19T08:10:00.000Z",
  },
};

function response(status: number, body = "") {
  return new Response(body, { status, headers: { "content-type": "application/json" } });
}

describe("worker claim client", () => {
  it("returns empty when the queue has no job", async () => {
    const fetchImpl = vi.fn(async () => response(409));
    await expect(claimOneWorkerJob({ ...input, fetchImpl })).resolves.toEqual({ kind: "empty" });
  });

  it("accepts validated metadata with a live lease", async () => {
    const fetchImpl = vi.fn(async () => response(200, JSON.stringify(claimedBody)));
    await expect(claimOneWorkerJob({ ...input, fetchImpl })).resolves.toMatchObject({
      kind: "claimed_metadata_only",
      job: { id: "job_12345678" },
      remainingLeaseMs: 10_000,
    });
    expect(fetchImpl).toHaveBeenCalledWith(expect.any(URL), expect.objectContaining({
      method: "POST",
      redirect: "error",
      cache: "no-store",
    }));
  });

  it("rejects wrong worker, extra payload fields and expired leases", async () => {
    const wrongWorker = { job: { ...claimedBody.job, leaseWorkerId: "KINGDOM_WORKER_02" } };
    await expect(claimOneWorkerJob({ ...input, fetchImpl: async () => response(200, JSON.stringify(wrongWorker)) }))
      .resolves.toMatchObject({ kind: "rejected", reason: "wrong_worker" });

    const withSource = { job: { ...claimedBody.job, sourceUrl: "https://evil.example/source.zip" } };
    await expect(claimOneWorkerJob({ ...input, fetchImpl: async () => response(200, JSON.stringify(withSource)) }))
      .resolves.toMatchObject({ kind: "rejected", reason: "unexpected_fields" });

    const expired = { job: { ...claimedBody.job, leaseUntil: "2026-12-19T08:09:49.000Z" } };
    await expect(claimOneWorkerJob({ ...input, fetchImpl: async () => response(200, JSON.stringify(expired)) }))
      .resolves.toMatchObject({ kind: "rejected", reason: "lease_expired" });
  });

  it("bounds the response body and rejects malformed JSON", async () => {
    await expect(claimOneWorkerJob({ ...input, fetchImpl: async () => response(200, "x".repeat(9000)) }))
      .resolves.toMatchObject({ kind: "rejected", reason: "response_too_large" });
    await expect(claimOneWorkerJob({ ...input, fetchImpl: async () => response(200, "{") }))
      .resolves.toMatchObject({ kind: "rejected", reason: "invalid_response_json" });
  });

  it("does not expose secret values in rejected results", async () => {
    const fetchImpl = vi.fn(async () => { throw new Error(input.sharedSecret); });
    const result = await claimOneWorkerJob({ ...input, fetchImpl });
    expect(JSON.stringify(result)).not.toContain(input.sharedSecret);
    expect(result).toEqual({ kind: "rejected", reason: "claim_request_failed" });
  });
});
