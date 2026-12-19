/**
 * Safe source archive policy for a future sandbox worker.
 *
 * This validates a list of archive entry metadata before extraction. Actual
 * archive parsing/extraction must be performed by a hardened adapter and must
 * re-check paths after normalization; this module never extracts files.
 */
export type ArchiveEntryMetadata = {
  path: string;
  kind: "file" | "directory" | "symlink" | "hardlink" | "device" | "fifo" | "socket";
  compressedBytes: number;
  uncompressedBytes: number;
};

export type ArchivePolicyResult =
  | { ok: true; entries: number; compressedBytes: number; uncompressedBytes: number }
  | { ok: false; reason: "invalid_input" | "too_many_entries" | "unsafe_path" | "unsupported_entry" | "invalid_size" | "archive_too_large" | "expansion_limit" };

const MAX_ENTRIES = 2000;
const MAX_COMPRESSED_BYTES = 50 * 1024 * 1024;
const MAX_UNCOMPRESSED_BYTES = 200 * 1024 * 1024;
const MAX_SINGLE_FILE_BYTES = 50 * 1024 * 1024;
const MAX_EXPANSION_RATIO = 100;

function isSafeRelativePath(path: string): boolean {
  if (!path || path.length > 512 || path.includes("\\") || path.includes("\0") ||
      path.startsWith("/") || /^[a-zA-Z]:/.test(path)) return false;
  const segments = path.split("/");
  return segments.every((segment) => segment.length > 0 && segment !== "." && segment !== "..");
}

export function validateArchiveEntries(input: unknown): ArchivePolicyResult {
  if (!Array.isArray(input)) return { ok: false, reason: "invalid_input" };
  if (input.length > MAX_ENTRIES) return { ok: false, reason: "too_many_entries" };

  let compressedBytes = 0;
  let uncompressedBytes = 0;
  const seen = new Set<string>();

  for (const value of input) {
    if (!value || typeof value !== "object" || Array.isArray(value))
      return { ok: false, reason: "invalid_input" };
    const entry = value as Record<string, unknown>;
    if (Object.keys(entry).length !== 4 ||
        !["path", "kind", "compressedBytes", "uncompressedBytes"].every((key) => Object.hasOwn(entry, key)) ||
        typeof entry.path !== "string" || typeof entry.kind !== "string" ||
        !Number.isSafeInteger(entry.compressedBytes) || !Number.isSafeInteger(entry.uncompressedBytes) ||
        (entry.compressedBytes as number) < 0 || (entry.uncompressedBytes as number) < 0)
      return { ok: false, reason: "invalid_size" };

    if (!isSafeRelativePath(entry.path)) return { ok: false, reason: "unsafe_path" };
    if (seen.has(entry.path)) return { ok: false, reason: "unsafe_path" };
    seen.add(entry.path);

    if (!["file", "directory"].includes(entry.kind)) return { ok: false, reason: "unsupported_entry" };
    if (entry.kind === "directory" && (entry.compressedBytes !== 0 || entry.uncompressedBytes !== 0))
      return { ok: false, reason: "invalid_size" };
    if (entry.kind === "file" && (entry.uncompressedBytes as number) > MAX_SINGLE_FILE_BYTES)
      return { ok: false, reason: "archive_too_large" };

    compressedBytes += entry.compressedBytes as number;
    uncompressedBytes += entry.uncompressedBytes as number;
    if (compressedBytes > MAX_COMPRESSED_BYTES) return { ok: false, reason: "archive_too_large" };
    if (uncompressedBytes > MAX_UNCOMPRESSED_BYTES) return { ok: false, reason: "archive_too_large" };
    if (compressedBytes === 0 ? uncompressedBytes > 1024 : uncompressedBytes > compressedBytes * MAX_EXPANSION_RATIO)
      return { ok: false, reason: "expansion_limit" };
  }

  return { ok: true, entries: input.length, compressedBytes, uncompressedBytes };
}
