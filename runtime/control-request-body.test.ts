import { describe, expect, it } from "vitest";
import { CONTROL_REQUEST_BODY_LIMIT, validateControlRequestBody } from "./control-request-body";

describe("runner control request body validation", () => {
  it.each(["prepare", "start", "stop", "restart"])("accepts allowlisted action %s", (action) => {
    expect(validateControlRequestBody(JSON.stringify({ action }))).toEqual({ ok: true, action });
  });

  it("rejects malformed JSON", () => {
    expect(validateControlRequestBody("{")).toMatchObject({ ok: false, status: 400 });
  });

  it.each(["null", "[]", "1", "\"text\"", "{}", '{"action":"exec"}', '{"action":"start","command":"run"}'])(
    "rejects invalid payload %s",
    (body) => {
      expect(validateControlRequestBody(body).ok).toBe(false);
    },
  );

  it("rejects payloads larger than 4 KiB", () => {
    const body = JSON.stringify({ action: "start", padding: "x".repeat(CONTROL_REQUEST_BODY_LIMIT) });
    expect(validateControlRequestBody(body)).toMatchObject({ ok: false, status: 413 });
  });

  it("accepts small valid JSON before action policy is applied", () => {
    expect(validateControlRequestBody('{"action":"stop"}')).toEqual({ ok: true, action: "stop" });
  });

  it("rejects an unknown field in a small body", () => {
    expect(validateControlRequestBody('{"action":"stop","extra":true}')).toMatchObject({ ok: false, status: 400 });
  });
});
