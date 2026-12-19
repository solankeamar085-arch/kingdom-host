/**
 * Creates the exact headers/body for the metadata-only worker claim request.
 * This helper does not send network requests or process returned jobs.
 */
import { createHash, randomBytes } from "node:crypto";
import { createWorkerRequestMac } from "./worker-hmac-auth";

export type SignedClaimRequest = {
  url: URL;
  body: string;
  headers: Record<string, string>;
};

export function createSignedClaimRequest(input: {
  controlPlaneUrl: URL;
  workerId: string;
  sharedSecret: string;
  leaseSeconds?: number;
  now?: Date;
  nonce?: string;
}): SignedClaimRequest {
  if (!/^[A-Z0-9_]{8,80}$/.test(input.workerId)) {
    throw new Error("Invalid worker ID.");
  }
  if (input.sharedSecret.length < 32) {
    throw new Error("Worker secret must contain at least 32 characters.");
  }
  const leaseSeconds = input.leaseSeconds ?? 60;
  if (!Number.isInteger(leaseSeconds) || leaseSeconds < 15 || leaseSeconds > 120) {
    throw new Error("Lease duration must be an integer from 15 to 120 seconds.");
  }
  if (input.controlPlaneUrl.protocol !== "https:" || input.controlPlaneUrl.username ||
      input.controlPlaneUrl.password) {
    throw new Error("Control plane URL must use HTTPS and contain no embedded credentials.");
  }

  const path = "/internal/worker/claim";
  const url = new URL(path, input.controlPlaneUrl);
  const body = JSON.stringify({ leaseSeconds });
  const timestamp = (input.now ?? new Date()).toISOString();
  const nonce = input.nonce ?? randomBytes(16).toString("hex");
  if (!/^[a-fA-F0-9]{32,128}$/.test(nonce)) throw new Error("Invalid worker nonce.");

  const bodySha256 = createHash("sha256").update(body, "utf8").digest("hex");
  const signature = createWorkerRequestMac({
    workerId: input.workerId,
    method: "POST",
    path,
    bodySha256,
    timestamp,
    nonce,
  }, input.sharedSecret);

  return {
    url,
    body,
    headers: {
      "content-type": "application/json",
      "x-kingdom-worker-id": input.workerId,
      "x-kingdom-worker-timestamp": timestamp,
      "x-kingdom-worker-nonce": nonce,
      "x-kingdom-worker-signature": signature,
    },
  };
}
