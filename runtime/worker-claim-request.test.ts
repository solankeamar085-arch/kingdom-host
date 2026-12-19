import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createSignedClaimRequest } from "./worker-claim-request";
import { verifyWorkerRequestMac } from "./worker-hmac-auth";

const secret = "secret-value-that-is-at-least-32-characters-long";

describe("signed worker claim request", () => {
  it("creates headers signing the exact raw JSON body", () => {
    const request = createSignedClaimRequest({
      controlPlaneUrl: new URL("https://kingdom-host.example"),
      workerId: "KINGDOM_WORKER_01",
      sharedSecret: secret,
      leaseSeconds: 45,
      now: new Date("2026-12-19T08:00:00.000Z"),
      nonce: "a".repeat(32),
    });
    const bodySha256 = createHash("sha256").update(request.body, "utf8").digest("hex");
    expect(request.url.href).toBe("https://kingdom-host.example/internal/worker/claim");
    expect(request.body).toBe('{"leaseSeconds":45}');
    expect(request.headers["x-kingdom-worker-timestamp"]).toBe("2026-12-19T08:00:00.000Z");
    expect(verifyWorkerRequestMac({
      workerId: request.headers["x-kingdom-worker-id"],
      method: "POST",
      path: "/internal/worker/claim",
      bodySha256,
      timestamp: request.headers["x-kingdom-worker-timestamp"],
      nonce: request.headers["x-kingdom-worker-nonce"],
    }, secret, request.headers["x-kingdom-worker-signature"])).toBe(true);
  });

  it("rejects insecure endpoint, weak secret, invalid ID and lease", () => {
    expect(() => createSignedClaimRequest({ controlPlaneUrl: new URL("http://host"), workerId: "KINGDOM_WORKER_01", sharedSecret: secret })).toThrow(/HTTPS/);
    expect(() => createSignedClaimRequest({ controlPlaneUrl: new URL("https://host"), workerId: "KINGDOM_WORKER_01", sharedSecret: "short" })).toThrow(/32 characters/);
    expect(() => createSignedClaimRequest({ controlPlaneUrl: new URL("https://host"), workerId: "bad-id", sharedSecret: secret })).toThrow(/worker ID/);
    expect(() => createSignedClaimRequest({ controlPlaneUrl: new URL("https://host"), workerId: "KINGDOM_WORKER_01", sharedSecret: secret, leaseSeconds: 121 })).toThrow(/15 to 120/);
  });
});
