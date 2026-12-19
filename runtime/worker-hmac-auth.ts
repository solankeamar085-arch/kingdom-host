import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export type WorkerMacRequest = {
  workerId: string;
  method: string;
  path: string;
  bodySha256: string;
  timestamp: string;
  nonce: string;
};

/**
 * HMAC-SHA256 request authentication primitive.
 * Caller must load a provisioned worker secret, validate the envelope,
 * authorize scope, and atomically consume the nonce before acting.
 */
export function canonicalWorkerMacMessage(request: WorkerMacRequest): string {
  return [
    request.workerId,
    request.method.toUpperCase(),
    request.path,
    request.bodySha256.toLowerCase(),
    request.timestamp,
    request.nonce.toLowerCase(),
  ].join("\n");
}

export function createWorkerRequestMac(request: WorkerMacRequest, secret: string): string {
  if (secret.length < 32) throw new Error("Worker secret must contain at least 32 characters.");
  if (!/^[a-f0-9]{64}$/i.test(request.bodySha256)) throw new Error("Invalid SHA-256 body hash.");
  return createHmac("sha256", secret).update(canonicalWorkerMacMessage(request), "utf8").digest("hex");
}

export function verifyWorkerRequestMac(request: WorkerMacRequest, secret: string, suppliedMac: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(suppliedMac) || secret.length < 32 ||
      !/^[a-f0-9]{64}$/i.test(request.bodySha256)) return false;
  const expected = Buffer.from(createWorkerRequestMac(request, secret), "hex");
  const supplied = Buffer.from(suppliedMac, "hex");
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}
