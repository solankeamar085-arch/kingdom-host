import { describe, expect, it } from "vitest";
import { createWorkerRequestMac, verifyWorkerRequestMac } from "./worker-hmac-auth";

const request = {
  workerId: "worker_123456",
  method: "POST",
  path: "/internal/worker/claim",
  bodySha256: "a".repeat(64),
  timestamp: "2026-12-19T10:00:00.000Z",
  nonce: "b".repeat(32),
};
const secret = "test-worker-secret-which-is-at-least-32-chars";

describe("worker HMAC request authentication", () => {
  it("accepts a correctly signed canonical request", () => {
    const mac = createWorkerRequestMac(request, secret);
    expect(verifyWorkerRequestMac(request, secret, mac)).toBe(true);
  });
  it("rejects altered method, path, body hash, timestamp, nonce, worker ID, or secret", () => {
    const mac = createWorkerRequestMac(request, secret);
    expect(verifyWorkerRequestMac({ ...request, path: "/other" }, secret, mac)).toBe(false);
    expect(verifyWorkerRequestMac({ ...request, method: "GET" }, secret, mac)).toBe(false);
    expect(verifyWorkerRequestMac({ ...request, bodySha256: "c".repeat(64) }, secret, mac)).toBe(false);
    expect(verifyWorkerRequestMac({ ...request, timestamp: "2026-12-19T10:00:01.000Z" }, secret, mac)).toBe(false);
    expect(verifyWorkerRequestMac({ ...request, nonce: "d".repeat(32) }, secret, mac)).toBe(false);
    expect(verifyWorkerRequestMac({ ...request, workerId: "worker_other" }, secret, mac)).toBe(false);
    expect(verifyWorkerRequestMac(request, "wrong-secret-which-is-at-least-32-chars", mac)).toBe(false);
  });
  it("rejects malformed MACs and short secrets", () => {
    expect(verifyWorkerRequestMac(request, secret, "bad")).toBe(false);
    expect(() => createWorkerRequestMac(request, "short")).toThrow();
  });
});
