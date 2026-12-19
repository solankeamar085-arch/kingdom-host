export type QueueClaimRequest = { leaseSeconds: number };

export type QueueClaimRequestResult =
  | { ok: true; value: QueueClaimRequest }
  | { ok: false };

/** Accept only leaseSeconds; caller must never choose a job/deployment/action. */
export function validateQueueClaimRequest(value: unknown): QueueClaimRequestResult {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { ok: false };
  const body = value as Record<string, unknown>;
  if (Object.keys(body).length !== 1 || !Object.hasOwn(body, "leaseSeconds") ||
      !Number.isSafeInteger(body.leaseSeconds) ||
      (body.leaseSeconds as number) < 15 || (body.leaseSeconds as number) > 120) {
    return { ok: false };
  }
  return { ok: true, value: { leaseSeconds: body.leaseSeconds as number } };
}
