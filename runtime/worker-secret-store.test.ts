import { describe, expect, it } from "vitest";
import { generateWorkerSecret, workerSecretFingerprint, workerSecretMatches } from "./worker-secret-store";

describe("worker secret primitives", () => {
  it("generates high-entropy URL-safe secrets", () => {
    const a = generateWorkerSecret(); const b = generateWorkerSecret();
    expect(a.length).toBeGreaterThanOrEqual(32);
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(a).not.toBe(b);
  });
  it("creates a short stable fingerprint without exposing the secret", () => {
    const secret = generateWorkerSecret();
    expect(workerSecretFingerprint(secret)).toBe(workerSecretFingerprint(secret));
    expect(workerSecretFingerprint(secret)).not.toBe(secret);
    expect(workerSecretFingerprint(secret)).toHaveLength(16);
  });
  it("compares secret candidates and rejects short values", () => {
    const secret = generateWorkerSecret();
    expect(workerSecretMatches(secret, secret)).toBe(true);
    expect(workerSecretMatches(secret, "wrong-secret")).toBe(false);
    expect(workerSecretMatches("short", "short")).toBe(false);
  });
});
