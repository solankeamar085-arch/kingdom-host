import { describe, expect, it, vi } from "vitest";
import { createSignedWorkerAck, sendWorkerAcknowledgement } from "./worker-ack-client";

const input = {
  controlPlaneUrl: new URL("https://kingdom-host.vercel.app"),
  workerId: "KINGDOM_WORKER_01",
  sharedSecret: "a".repeat(40),
  ack: {
    jobId: "job_12345678", fencingToken: 3, expectedStatus: "preparing" as const,
    nextStatus: "starting" as const, resultCode: "ok" as const,
  },
  now: new Date("2026-12-19T08:00:00.000Z"),
  nonce: "b".repeat(32),
};

describe("worker acknowledgement client", () => {
  it("builds signed, metadata-only ack requests", () => {
    const req = createSignedWorkerAck(input);
    expect(req.url.pathname).toBe("/internal/worker/ack");
    expect(JSON.parse(req.body)).toEqual(input.ack);
    expect(req.headers["x-kingdom-worker-signature"]).toMatch(/^[a-f0-9]{64}$/);
  });

  it("accepts the strict success response", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ acknowledged: true, status: "starting" }), { status: 200 }));
    await expect(sendWorkerAcknowledgement({ ...input, fetchImpl })).resolves.toEqual({
      kind: "acknowledged", status: "starting",
    });
  });

  it("classifies auth and stale lease failures", async () => {
    await expect(sendWorkerAcknowledgement({ ...input, fetchImpl: async () => new Response("", { status: 401 }) }))
      .resolves.toEqual({ kind: "rejected", reason: "unauthorized" });
    await expect(sendWorkerAcknowledgement({ ...input, fetchImpl: async () => new Response("", { status: 409 }) }))
      .resolves.toEqual({ kind: "rejected", reason: "stale_or_rejected" });
  });

  it("rejects unexpected fields and oversized responses", async () => {
    await expect(sendWorkerAcknowledgement({ ...input, fetchImpl: async () => new Response(JSON.stringify({
      acknowledged: true, status: "starting", extra: "no",
    }), { status: 200 }) })).resolves.toMatchObject({ kind: "rejected", reason: "invalid_response" });
    await expect(sendWorkerAcknowledgement({ ...input, fetchImpl: async () => new Response("x".repeat(3000), { status: 200 }) }))
      .resolves.toMatchObject({ kind: "rejected", reason: "invalid_response" });
  });

  it("never returns secret-bearing network errors", async () => {
    const result = await sendWorkerAcknowledgement({ ...input, fetchImpl: async () => { throw new Error(input.sharedSecret); } });
    expect(JSON.stringify(result)).not.toContain(input.sharedSecret);
    expect(result).toEqual({ kind: "rejected", reason: "network_error" });
  });
});
