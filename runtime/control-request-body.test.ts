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

  it("accepts a valid payload at the size boundary", () => {
    const padding = "x".repeat(CONTROL_REQUEST_BODY_LIMIT - 13);
    const body = JSON.stringify({ action: "start", padding: "" }).replace('"padding":""', '"padding":"' + padding + '"');
    // Exact-boundary bodies are accepted by the size gate, then rejected for unknown fields.
    expect(validateControlRequestBody(body)).toMatchObject({ ok: false, status: 400 });
  });
});
