import { describe, expect, it, vi } from "vitest";
import { createWorkerRequestMac } from "./worker-hmac-auth";
import { authenticateWorkerRequest } from "./authenticate-worker-request";

const secret = "this-is-a-test-secret-with-more-than-32-chars";
const timestamp = "2026-12-19T00:00:00.000Z";
const base = { workerId: "worker_123456", method: "POST", path: "/internal/claim", bodySha256: "a".repeat(64), timestamp, nonce: "b".repeat(32) };
const envelope = { workerId: base.workerId, timestamp, nonce: base.nonce, signature: createWorkerRequestMac(base, secret) };
function deps(overrides: Record<string, unknown> = {}) {
  return { loadSecret: vi.fn(async () => secret), authorizeScope: vi.fn(async () => true), consumeNonce: vi.fn(async () => true), ...overrides };
}
describe("authenticateWorkerRequest", () => {
  it("validates MAC, scope, then consumes nonce", async () => {
    const d = deps();
    const result = await authenticateWorkerRequest({ envelope, method: base.method, path: base.path, bodySha256: base.bodySha256, nowMs: Date.parse(timestamp) }, d);
    expect(result).toEqual({ authenticated: true, workerId: base.workerId });
    expect(d.loadSecret).toHaveBeenCalledOnce(); expect(d.authorizeScope).toHaveBeenCalledOnce(); expect(d.consumeNonce).toHaveBeenCalledOnce();
  });
  it("does not consume nonce for invalid MAC", async () => {
    const d = deps();
    const result = await authenticateWorkerRequest({ envelope: { ...envelope, signature: "0".repeat(64) }, method: base.method, path: base.path, bodySha256: base.bodySha256, nowMs: Date.parse(timestamp) }, d);
    expect(result).toEqual({ authenticated: false, reason: "invalid_mac" }); expect(d.consumeNonce).not.toHaveBeenCalled();
  });
  it("does not consume nonce when scope is denied", async () => {
    const d = deps({ authorizeScope: vi.fn(async () => false) });
    const result = await authenticateWorkerRequest({ envelope, method: base.method, path: base.path, bodySha256: base.bodySha256, nowMs: Date.parse(timestamp) }, d);
    expect(result).toEqual({ authenticated: false, reason: "scope_denied" }); expect(d.consumeNonce).not.toHaveBeenCalled();
  });
  it("rejects replay", async () => {
    const d = deps({ consumeNonce: vi.fn(async () => false) });
    const result = await authenticateWorkerRequest({ envelope, method: base.method, path: base.path, bodySha256: base.bodySha256, nowMs: Date.parse(timestamp) }, d);
    expect(result).toEqual({ authenticated: false, reason: "replay" });
  });
});
