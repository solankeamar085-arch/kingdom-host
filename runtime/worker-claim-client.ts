import { createSignedClaimRequest } from "./worker-claim-request";
import { validateClaimResponse, type ClaimedWorkerJob } from "./worker-claim-response";
import { evaluateClaimLease } from "./worker-claim-lease";

const MAX_RESPONSE_BYTES = 8 * 1024;

export type WorkerClaimResult =
  | { kind: "empty" }
  | { kind: "claimed_metadata_only"; job: ClaimedWorkerJob; remainingLeaseMs: number }
  | { kind: "rejected"; reason: string };

type FetchLike = (input: URL, init: RequestInit) => Promise<Response>;

async function readBoundedText(response: Response, maxBytes: number): Promise<string | null> {
  const declaredLength = response.headers.get("content-length");
  if (declaredLength && /^\d+$/.test(declaredLength) && Number(declaredLength) > maxBytes) {
    return null;
  }

  if (!response.body) {
    const text = await response.text();
    return Buffer.byteLength(text, "utf8") <= maxBytes ? text : null;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(merged);
}

/**
 * Performs one authenticated claim request and validates metadata + lease.
 * It deliberately does not download source files or execute member code.
 */
export async function claimOneWorkerJob(input: {
  workerId: string;
  controlPlaneUrl: URL;
  sharedSecret: string;
  leaseSeconds?: number;
  now?: Date;
  nonce?: string;
  fetchImpl?: FetchLike;
}): Promise<WorkerClaimResult> {
  let signed;
  try {
    signed = createSignedClaimRequest(input);
  } catch {
    return { kind: "rejected", reason: "invalid_claim_configuration" };
  }

  let response: Response;
  try {
    response = await (input.fetchImpl ?? fetch)(signed.url, {
      method: "POST",
      headers: signed.headers,
      body: signed.body,
      redirect: "error",
      cache: "no-store",
    });
  } catch {
    return { kind: "rejected", reason: "claim_request_failed" };
  }

  if (response.status === 204 || response.status === 409) return { kind: "empty" };
  if (response.status !== 200) {
    return { kind: "rejected", reason: response.status === 401 ? "claim_not_authorized" : "unexpected_http_status" };
  }

  let text: string | null;
  try {
    text = await readBoundedText(response, MAX_RESPONSE_BYTES);
  } catch {
    return { kind: "rejected", reason: "invalid_response_encoding" };
  }
  if (text === null) return { kind: "rejected", reason: "response_too_large" };

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { kind: "rejected", reason: "invalid_response_json" };
  }

  const validated = validateClaimResponse(parsed, input.workerId);
  if (!validated.ok) return { kind: "rejected", reason: validated.reason };

  const lease = evaluateClaimLease(validated.job, (input.now ?? new Date()).getTime());
  if (lease.kind !== "accepted_metadata_only") return { kind: "rejected", reason: lease.reason };

  return {
    kind: "claimed_metadata_only",
    job: lease.job,
    remainingLeaseMs: lease.remainingLeaseMs,
  };
}
