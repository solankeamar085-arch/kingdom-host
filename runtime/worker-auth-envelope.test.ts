import { describe, expect, it } from "vitest";
import { validateWorkerAuthEnvelope } from "./worker-auth-envelope";

const now = Date.parse("2026-12-19T10:00:00.000Z");
const valid = {
  workerId: "worker_123456", timestamp: "2026-12-19T10:00:00.000Z",
  nonce: "a".repeat(32), signature: "b".repeat(64),
};

describe("worker auth envelope validation", () => {
  it("accepts canonical envelope shape within time window", () => {
    expect(validateWorkerAuthEnvelope(valid, now).valid).toBe(true);
  });
  it("rejects missing, extra, or malformed fields", () => {
    expect(validateWorkerAuthEnvelope(null, now).valid).toBe(false);
    expect(validateWorkerAuthEnvelope({ ...valid, extra: true }, now).valid).toBe(false);
    expect(validateWorkerAuthEnvelope({ ...valid, nonce: "short" }, now).valid).toBe(false);
    expect(validateWorkerAuthEnvelope({ ...valid, signature: "bad" }, now).valid).toBe(false);
  });
  it("rejects noncanonical and stale timestamps", () => {
    expect(validateWorkerAuthEnvelope({ ...valid, timestamp: "yesterday" }, now).valid).toBe(false);
    expect(validateWorkerAuthEnvelope({ ...valid, timestamp: "2026-12-19T09:58:00.000Z" }, now).valid).toBe(false);
    expect(validateWorkerAuthEnvelope({ ...valid, timestamp: "2026-12-19T10:01:01.000Z" }, now).valid).toBe(false);
  });
});
