import { describe, expect, it } from "vitest";
import { createSignedWorkerHeartbeat, renewWorkerHeartbeat } from "./worker-heartbeat-client";

const input = {
  controlPlaneUrl: new URL("https://kingdom-host.vercel.app"),
  workerId: "KINGDOM_WORKER_01",
  sharedSecret: "a".repeat(40),
  jobId: "job_12345678",
  fencingToken: 5,
  leaseSeconds: 45,
  now: new Date("2026-12-19T08:00:00.000Z"),
  nonce: "c".repeat(32),
};

describe("worker heartbeat client", () => {
  it("creates a signed heartbeat with bounded lease duration", () => {
    const req = createSignedWorkerHeartbeat(input);
    expect(req.url.pathname).toBe("/internal/worker/heartbeat");
    expect(JSON.parse(req.body)).toEqual({
      jobId: input.jobId, fencingToken: 5, leaseSeconds: 45,
    });
    expect(req.headers["x-kingdom-worker-signature"]).toMatch(/^[a-f0-9]{64}$/);
  });

  it("accepts a strict successful renewal response", async () => {
    await expect(renewWorkerHeartbeat({
      ...input,
      fetchImpl: async () => new Response(JSON.stringify({
        renewed: true, leaseUntil: "2026-12-19T08:00:45.000Z",
      }), { status: 200 }),
    })).resolves.toEqual({ kind: "renewed", leaseUntil: "2026-12-19T08:00:45.000Z" });
  });

  it("classifies auth and stale lease errors", async () => {
    await expect(renewWorkerHeartbeat({ ...input, fetchImpl: async () => new Response("", { status: 401 }) }))
      .resolves.toEqual({ kind: "rejected", reason: "unauthorized" });
    await expect(renewWorkerHeartbeat({ ...input, fetchImpl: async () => new Response("", { status: 409 }) }))
      .resolves.toEqual({ kind: "rejected", reason: "stale_lease" });
  });

  it("rejects malformed, oversized and extra-field responses", async () => {
    await expect(renewWorkerHeartbeat({ ...input, fetchImpl: async () => new Response("{", { status: 200 }) }))
      .resolves.toMatchObject({ kind: "rejected", reason: "invalid_response" });
    await expect(renewWorkerHeartbeat({ ...input, fetchImpl: async () => new Response("x".repeat(3000), { status: 200 }) }))
      .resolves.toMatchObject({ kind: "rejected", reason: "invalid_response" });
    await expect(renewWorkerHeartbeat({ ...input, fetchImpl: async () => new Response(JSON.stringify({
      renewed: true, leaseUntil: "2026-12-19T08:00:45.000Z", extra: true,
    }), { status: 200 }) })).resolves.toMatchObject({ kind: "rejected", reason: "invalid_response" });
  });
});
