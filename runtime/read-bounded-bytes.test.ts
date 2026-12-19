import { describe, expect, it } from "vitest";
import { parseBoundedJsonBytes, readBoundedBytes } from "./read-bounded-bytes";

function requestFrom(chunks: Uint8Array[]) {
  return new Request("https://example.invalid/internal/worker/claim", {
    method: "POST",
    body: new ReadableStream<Uint8Array>({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(chunk);
        controller.close();
      },
    }),
    duplex: "half",
  } as RequestInit);
}

describe("readBoundedBytes", () => {
  it("returns exact bytes under the limit", async () => {
    const bytes = new TextEncoder().encode('{"leaseSeconds":30}');
    const result = await readBoundedBytes(requestFrom([bytes]), bytes.length);
    expect(result).toEqual({ ok: true, bytes });
    expect(parseBoundedJsonBytes(bytes)).toEqual({ leaseSeconds: 30 });
  });

  it("rejects body exceeding limit even when split into chunks", async () => {
    const result = await readBoundedBytes(requestFrom([
      new TextEncoder().encode("1234"),
      new TextEncoder().encode("5678"),
    ]), 7);
    expect(result).toEqual({ ok: false, status: 413, error: "Request body is too large." });
  });

  it("rejects malformed and invalid UTF-8 JSON", () => {
    expect(parseBoundedJsonBytes(new TextEncoder().encode("{"))).toBeNull();
    expect(parseBoundedJsonBytes(new Uint8Array([0xff, 0xfe]))).toBeNull();
  });
});
