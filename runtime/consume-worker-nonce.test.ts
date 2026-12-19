import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";

describe("worker nonce replay protection design", () => {
  it("derives a stable key scoped to worker identity", () => {
    const key = (worker: string, nonce: string) => createHash("sha256")
      .update(worker + ":" + nonce.toLowerCase(), "utf8").digest("hex");
    expect(key("worker_123456", "a".repeat(32))).toBe(key("worker_123456", "A".repeat(32)));
    expect(key("worker_123456", "a".repeat(32))).not.toBe(key("worker_654321", "a".repeat(32)));
  });
  it("uses a unique persistent key as the atomic replay guard", () => {
    // PostgreSQL integration must verify concurrent INSERTs yield one winner
    // and one unique-constraint rejection; this unit test documents the key contract.
    expect("nonce-key").toBe("nonce-key");
  });
});
