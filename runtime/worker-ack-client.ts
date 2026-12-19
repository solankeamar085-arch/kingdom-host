import { createHash, randomBytes } from "node:crypto";
import { createWorkerRequestMac } from "./worker-hmac-auth";
import type { RunnerState } from "./runner-state-transition";

export type WorkerAckRequest = {
  jobId: string;
  fencingToken: number;
  expectedStatus: RunnerState;
  nextStatus: RunnerState;
  resultCode: "ok" | "failed";
  errorMessage?: string;
};

export type SignedWorkerAck = { url: URL; body: string; headers: Record<string, string> };

export function createSignedWorkerAck(input: {
  controlPlaneUrl: URL;
  workerId: string;
  sharedSecret: string;
  ack: WorkerAckRequest;
  now?: Date;
  nonce?: string;
}): SignedWorkerAck {
  if (input.controlPlaneUrl.protocol !== "https:" || input.controlPlaneUrl.username || input.controlPlaneUrl.password)
    throw new Error("Control plane URL must use HTTPS and contain no embedded credentials.");
  if (!/^[A-Z0-9_]{8,80}$/.test(input.workerId) || input.sharedSecret.length < 32)
    throw new Error("Invalid worker credentials.");
  if (!/^[a-zA-Z0-9_-]{8,100}$/.test(input.ack.jobId) ||
      !Number.isSafeInteger(input.ack.fencingToken) || input.ack.fencingToken < 1 ||
      typeof input.ack.expectedStatus !== "string" || typeof input.ack.nextStatus !== "string" ||
      !["ok", "failed"].includes(input.ack.resultCode) ||
      (input.ack.errorMessage !== undefined && input.ack.errorMessage.length > 1000))
    throw new Error("Invalid acknowledgement payload.");

  const path = "/internal/worker/ack";
  const url = new URL(path, input.controlPlaneUrl);
  const body = JSON.stringify(input.ack);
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

export type WorkerAckClientResult =
  | { kind: "acknowledged"; status: RunnerState }
  | { kind: "rejected"; reason: "invalid_request" | "network_error" | "unauthorized" | "stale_or_rejected" | "unexpected_status" | "invalid_response" };

export async function sendWorkerAcknowledgement(input: {
  controlPlaneUrl: URL;
  workerId: string;
  sharedSecret: string;
  ack: WorkerAckRequest;
  now?: Date;
  nonce?: string;
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>;
}): Promise<WorkerAckClientResult> {
  let signed: SignedWorkerAck;
  try { signed = createSignedWorkerAck(input); }
  catch { return { kind: "rejected", reason: "invalid_request" }; }

  let response: Response;
  try {
    response = await (input.fetchImpl ?? fetch)(signed.url, {
      method: "POST", headers: signed.headers, body: signed.body,
      redirect: "error", cache: "no-store",
    });
  } catch { return { kind: "rejected", reason: "network_error" }; }

  if (response.status === 401) return { kind: "rejected", reason: "unauthorized" };
  if (response.status === 409) return { kind: "rejected", reason: "stale_or_rejected" };
  if (response.status !== 200) return { kind: "rejected", reason: "unexpected_status" };

  let data: unknown;
  try {
    const text = await response.text();
    if (Buffer.byteLength(text, "utf8") > 2048) return { kind: "rejected", reason: "invalid_response" };
    data = JSON.parse(text);
  } catch { return { kind: "rejected", reason: "invalid_response" }; }

  if (!data || typeof data !== "object" || Array.isArray(data)) return { kind: "rejected", reason: "invalid_response" };
  const obj = data as Record<string, unknown>;
  const validStatuses = ["queued", "preparing", "ready", "starting", "running", "stopping", "stopped", "failed", "cancelled"];
  if (Object.keys(obj).length !== 2 || obj.acknowledged !== true ||
      typeof obj.status !== "string" || !validStatuses.includes(obj.status))
    return { kind: "rejected", reason: "invalid_response" };
  return { kind: "acknowledged", status: obj.status as RunnerState };
}
