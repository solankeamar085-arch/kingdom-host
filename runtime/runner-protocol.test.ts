import { describe, expect, it } from "vitest";
import { validateRunnerRequest } from "./runner-protocol";

const validRequest = {
  protocolVersion: 1,
  deploymentId: "deploy_12345678",
  action: "prepare",
  idempotencyKey: "request_key_123456789",
  requestedAt: "2026-12-19T08:00:00.000Z",
};

describe("runner metadata protocol validation", () => {
  it("accepts a valid metadata-only request", () => {
    const result = validateRunnerRequest(validRequest);
    expect(result.valid).toBe(true);
  });

  it("rejects unknown fields such as arbitrary commands", () => {
    const result = validateRunnerRequest({ ...validRequest, command: "npm start" });
    expect(result.valid).toBe(false);
  });

  it("rejects source code or secret fields", () => {
    expect(validateRunnerRequest({ ...validRequest, source: "user code" }).valid).toBe(false);
    expect(validateRunnerRequest({ ...validRequest, env: { TOKEN: "secret" } }).valid).toBe(false);
  });

  it("rejects unsupported protocol versions and actions", () => {
    expect(validateRunnerRequest({ ...validRequest, protocolVersion: 99 }).valid).toBe(false);
    expect(validateRunnerRequest({ ...validRequest, action: "execute" }).valid).toBe(false);
  });

  it("rejects malformed deployment IDs, idempotency keys, and timestamps", () => {
    expect(validateRunnerRequest({ ...validRequest, deploymentId: "x" }).valid).toBe(false);
    expect(validateRunnerRequest({ ...validRequest, idempotencyKey: "tiny" }).valid).toBe(false);
    expect(validateRunnerRequest({ ...validRequest, requestedAt: "not-a-date" }).valid).toBe(false);
  });

  it("rejects arrays and null", () => {
    expect(validateRunnerRequest(null).valid).toBe(false);
    expect(validateRunnerRequest([]).valid).toBe(false);
  });
});
