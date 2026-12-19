import { describe, expect, it } from "vitest";
import { validateRunnerRequest } from "./runner-protocol";

const fixedNow = Date.parse("2026-12-19T08:00:00.000Z");
const validRequest = {
  protocolVersion: 1,
  deploymentId: "deploy_12345678",
  action: "prepare",
  idempotencyKey: "request_key_123456789",
  requestedAt: "2026-12-19T08:00:00.000Z",
};

describe("runner metadata protocol validation", () => {
  it("accepts a valid metadata-only request inside the clock window", () => {
    const result = validateRunnerRequest(validRequest, fixedNow);
    expect(result.valid).toBe(true);
  });

  it("rejects unknown fields such as arbitrary commands", () => {
    expect(validateRunnerRequest({ ...validRequest, command: "npm start" }, fixedNow).valid).toBe(false);
  });

  it("rejects source code or secret fields", () => {
    expect(validateRunnerRequest({ ...validRequest, source: "user code" }, fixedNow).valid).toBe(false);
    expect(validateRunnerRequest({ ...validRequest, env: { TOKEN: "secret" } }, fixedNow).valid).toBe(false);
  });

  it("rejects unsupported protocol versions and actions", () => {
    expect(validateRunnerRequest({ ...validRequest, protocolVersion: 99 }, fixedNow).valid).toBe(false);
    expect(validateRunnerRequest({ ...validRequest, action: "execute" }, fixedNow).valid).toBe(false);
  });

  it("rejects malformed deployment IDs and idempotency keys", () => {
    expect(validateRunnerRequest({ ...validRequest, deploymentId: "x" }, fixedNow).valid).toBe(false);
    expect(validateRunnerRequest({ ...validRequest, idempotencyKey: "tiny" }, fixedNow).valid).toBe(false);
  });

  it("rejects invalid, noncanonical, stale, and future timestamps", () => {
    expect(validateRunnerRequest({ ...validRequest, requestedAt: "not-a-date" }, fixedNow).valid).toBe(false);
    expect(validateRunnerRequest({ ...validRequest, requestedAt: "2026-12-19T08:00:00+00:00" }, fixedNow).valid).toBe(false);
    expect(validateRunnerRequest({ ...validRequest, requestedAt: "2026-12-19T07:54:59.000Z" }, fixedNow).valid).toBe(false);
    expect(validateRunnerRequest({ ...validRequest, requestedAt: "2026-12-19T08:05:01.000Z" }, fixedNow).valid).toBe(false);
  });

  it("rejects arrays and null", () => {
    expect(validateRunnerRequest(null, fixedNow).valid).toBe(false);
    expect(validateRunnerRequest([], fixedNow).valid).toBe(false);
  });
});
