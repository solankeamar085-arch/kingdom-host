import { createHash, randomBytes } from "node:crypto";
import { createWorkerRequestMac } from "./worker-hmac-auth";

export type SignedWorkerHeartbeat = {
  url: URL;
  body: string;
  headers: Record<string, string>;
};

export function createSignedWorkerHeartbeat(input: {
  controlPlaneUrl: URL;
  workerId: string;
  sharedSecret: string;
  jobId: string;
  fencingToken: number;
  leaseSeconds?: number;
  now?: Date;
  nonce?: string;
}): SignedWorkerHeartbeat {
  if (input.controlPlaneUrl.protocol !== "https:" || input.controlPlaneUrl.username || input.controlPlaneUrl.password)
    throw new Error("Control plane URL must use HTTPS and contain no embedded credentials.");
  if (!/^[A-Z0-9_]{8,80}$/.test(input.workerId) || input.sharedSecret.length < 32)
    throw new Error("Invalid worker credentials.");
  if (!/^[a-zA-Z0-9_-]{8,100}$/.test(input.jobId) ||
      !Number.isSafeInteger(input.fencingToken) || input.fencingToken < 1)
    throw new Error("Invalid lease identity.");
  const leaseSeconds = input.leaseSeconds ?? 60;
  if (!Number.isSafeInteger(leaseSeconds) || leaseSeconds < 15 || leaseSeconds > 120)
    throw new Error("Lease duration must be from 15 to 120 seconds.");

  const path = "/internal/worker/heartbeat";
  const url = new URL(path, input.controlPlaneUrl);
  const body = JSON.stringify({ jobId: input.jobId, fencingToken: input.fencingToken, leaseSeconds });
  const timestamp = (input.now ?? new Date()).toISOString();
  const nonce = input.nonce ?? randomBytes(16).toString("hex");
  if (!/^[a-fA-F0-9]{32,128}$/.test(nonce)) throw new Error("Invalid worker nonce.");
  const bodySha256 = createHash("sha256").update(body, "utf8").digest("hex");
  const signature = createWorkerRequestMac({
    workerId: input.workerId, method: "POST", path, bodySha256, timestamp, nonce,
  }, input.sharedSecret);
  return {
    url, body,
    headers: {
      "content-type": "application/json",
      "x-kingdom-worker-id": input.workerId,
      "x-kingdom-worker-timestamp": timestamp,
      "x-kingdom-worker-nonce": nonce,
      "x-kingdom-worker-signature": signature,
    },
  };
}

export type WorkerHeartbeatResult =
  | { kind: "renewed"; leaseUntil: string }
  | { kind: "rejected"; reason: "invalid_request" | "network_error" | "unauthorized" | "stale_lease" | "unexpected_status" | "invalid_response" };

export async function renewWorkerHeartbeat(input: {
  controlPlaneUrl: URL;
  workerId: string;
  sharedSecret: string;
  jobId: string;
  fencingToken: number;
  leaseSeconds?: number;
  now?: Date;
  nonce?: string;
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>;
}): Promise<WorkerHeartbeatResult> {
  let signed: SignedWorkerHeartbeat;
  try { signed = createSignedWorkerHeartbeat(input); }
  catch { return { kind: "rejected", reason: "invalid_request" }; }

  let response: Response;
  try {
    response = await (input.fetchImpl ?? fetch)(signed.url, {
      method: "POST", headers: signed.headers, body: signed.body,
      redirect: "error", cache: "no-store",
    });
  } catch { return { kind: "rejected", reason: "network_error" }; }

  if (response.status === 401) return { kind: "rejected", reason: "unauthorized" };
  if (response.status === 409) return { kind: "rejected", reason: "stale_lease" };
  if (response.status !== 200) return { kind: "rejected", reason: "unexpected_status" };

  let parsed: unknown;
  try {
    const text = await response.text();
    if (Buffer.byteLength(text, "utf8") > 2048) return { kind: "rejected", reason: "invalid_response" };
    parsed = JSON.parse(text);
  } catch { return { kind: "rejected", reason: "invalid_response" }; }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { kind: "rejected", reason: "invalid_response" };
  const obj = parsed as Record<string, unknown>;
  if (Object.keys(obj).length !== 2 || obj.renewed !== true ||
      typeof obj.leaseUntil !== "string" || !Number.isFinite(Date.parse(obj.leaseUntil)) ||
      new Date(Date.parse(obj.leaseUntil)).toISOString() !== obj.leaseUntil)
    return { kind: "rejected", reason: "invalid_response" };
  return { kind: "renewed", leaseUntil: obj.leaseUntil };
}
