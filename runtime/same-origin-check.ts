export type OriginCheckResult = { ok: true } | { ok: false; status: 403; error: string };

/** Defense-in-depth same-origin check for browser cookie-authenticated writes. */
export function validateSameOrigin(requestOrigin: string | null, expectedOrigin: string): OriginCheckResult {
  if (!requestOrigin) {
    return { ok: false, status: 403, error: "Origin header required." };
  }

  try {
    const received = new URL(requestOrigin);
    const expected = new URL(expectedOrigin);
    if (
      received.origin !== expected.origin ||
      (received.protocol !== "https:" && received.hostname !== "localhost")
    ) {
      return { ok: false, status: 403, error: "Cross-origin request blocked." };
    }
  } catch {
    return { ok: false, status: 403, error: "Invalid request origin." };
  }

  return { ok: true };
}
