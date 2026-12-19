import { describe, expect, it } from "vitest";
import { readBoundedJson } from "./read-bounded-json";

function makeRequest(body: string, headers?: HeadersInit) {
  return new Request("https://example.test/api", {
    method: "POST",
    headers,
    body,
  });
}

describe("readBoundedJson", () => {
  it("parses valid JSON", async () => {
    expect(await readBoundedJson(makeRequest('{"name":"test"}'), 100)).toEqual({
      ok: true,
      value: { name: "test" },
    });
  });

  it("rejects malformed JSON", async () => {
    expect(await readBoundedJson(makeRequest("{"), 100)).toMatchObject({
      ok: false,
      status: 400,
    });
  });

  it("rejects an empty body", async () => {
    expect(await readBoundedJson(makeRequest(""), 100)).toMatchObject({
      ok: false,
      status: 400,
    });
  });

  it("enforces actual stream size even if Content-Length is absent", async () => {
    const body = JSON.stringify({ data: "x".repeat(200) });
    expect(await readBoundedJson(makeRequest(body), 100)).toMatchObject({
      ok: false,
      status: 413,
    });
  });

  it("enforces actual stream size even if Content-Length is misleading", async () => {
    const body = JSON.stringify({ data: "x".repeat(200) });
    expect(await readBoundedJson(makeRequest(body, { "content-length": "1" }), 100)).toMatchObject({
      ok: false,
      status: 413,
    });
  });

  it("accepts a body exactly at the byte limit", async () => {
    const body = '{"ok":true}';
    expect(await readBoundedJson(makeRequest(body), new TextEncoder().encode(body).byteLength)).toEqual({
      ok: true,
      value: { ok: true },
    });
  });
});
