export const CONTROL_REQUEST_BODY_LIMIT = 4096;
export const CONTROL_ALLOWED_ACTIONS = new Set(["prepare", "start", "stop", "restart"]);

export type ControlBodyResult =
  | { ok: true; action: string }
  | { ok: false; status: 400 | 413; error: string };

/** Pure validation helper for the queue-only deployment control endpoint. */
export function validateControlRequestBody(bodyText: string): ControlBodyResult {
  if (new TextEncoder().encode(bodyText).byteLength > CONTROL_REQUEST_BODY_LIMIT) {
    return { ok: false, status: 413, error: "Request body is too large." };
  }

  let body: unknown;
  try {
    body = JSON.parse(bodyText);
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON body." };
  }

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).some((field) => field !== "action") ||
    !("action" in body) ||
    typeof body.action !== "string" ||
    !CONTROL_ALLOWED_ACTIONS.has(body.action)
  ) {
    return { ok: false, status: 400, error: "Action must be prepare, start, stop, or restart." };
  }

  return { ok: true, action: body.action };
}
