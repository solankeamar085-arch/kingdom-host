import { describe, expect, it } from "vitest";
import { validateArchiveEntries } from "./archive-entry-policy";

const file = (path: string, compressedBytes = 100, uncompressedBytes = 500) => ({
  path, kind: "file" as const, compressedBytes, uncompressedBytes,
});

describe("archive entry policy", () => {
  it("accepts simple relative files and directories", () => {
    const result = validateArchiveEntries([
      { path: "project", kind: "directory", compressedBytes: 0, uncompressedBytes: 0 },
      file("project/package.json"),
      file("project/src/index.js"),
    ]);
    expect(result).toMatchObject({ ok: true, entries: 3 });
  });

  it("rejects unsafe paths", () => {
    for (const path of ["../secret", "project/../../escape", "/etc/passwd", "C:/windows/file", "project\\\\evil", "project//file", "project/./file"]) {
      expect(validateArchiveEntries([file(path)])).toEqual({ ok: false, reason: "unsafe_path" });
    }
  });

  it("rejects symlinks, hardlinks, and special entries", () => {
    for (const kind of ["symlink", "hardlink", "device", "fifo", "socket"]) {
      expect(validateArchiveEntries([{ path: "project/item", kind, compressedBytes: 0, uncompressedBytes: 0 }]))
        .toEqual({ ok: false, reason: "unsupported_entry" });
    }
  });

  it("rejects duplicate paths and too many entries", () => {
    expect(validateArchiveEntries([file("same"), file("same")]))
      .toEqual({ ok: false, reason: "unsafe_path" });
    expect(validateArchiveEntries(Array.from({ length: 2001 }, (_, i) => file(`f${i}`))))
      .toEqual({ ok: false, reason: "too_many_entries" });
  });

  it("enforces total, single-file, and expansion limits", () => {
    expect(validateArchiveEntries([file("huge", 100, 60 * 1024 * 1024)]))
      .toEqual({ ok: false, reason: "archive_too_large" });
    expect(validateArchiveEntries([file("bomb", 1, 100000)]))
      .toEqual({ ok: false, reason: "expansion_limit" });
    expect(validateArchiveEntries([file("large", 51 * 1024 * 1024, 51 * 1024 * 1024)]))
      .toEqual({ ok: false, reason: "archive_too_large" });
  });

  it("rejects malformed sizes and non-array input", () => {
    expect(validateArchiveEntries("archive")).toEqual({ ok: false, reason: "invalid_input" });
    expect(validateArchiveEntries([{ path: "x", kind: "file", compressedBytes: -1, uncompressedBytes: 5 }]))
      .toEqual({ ok: false, reason: "invalid_size" });
  });
});
