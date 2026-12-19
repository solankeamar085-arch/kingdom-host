import "server-only";
import { validateWorkerAuthEnvelope } from "./worker-auth-envelope";
import { verifyWorkerRequestMac, type WorkerMacRequest } from "./worker-hmac-auth";

export type WorkerRequestAuthInput = {
  envelope: unknown;
  method: string;
  path: string;
  bodySha256: string;
  nowMs?: number;
};

export type WorkerRequestAuthDependencies = {
  loadSecret: (workerId: string) => Promise<string | null>;
  authorizeScope: (workerId: string, method: string, path: string, bodySha256: string) => Promise<boolean>;
  consumeNonce: (input: { workerId: string; nonce: string; timestamp: string }) => Promise<boolean>;
};

export type WorkerRequestAuthResult =
  | { authenticated: true; workerId: string }
  | { authenticated: false; reason: "invalid_envelope" | "unknown_worker" | "invalid_mac" | "scope_denied" | "replay" };

/** Authentication composition; no worker operation should run before success. */
export async function authenticateWorkerRequest(
  input: WorkerRequestAuthInput,
  dependencies: WorkerRequestAuthDependencies,
): Promise<WorkerRequestAuthResult> {
  const validated = validateWorkerAuthEnvelope(input.envelope, input.nowMs);
  if (!validated.valid) return { authenticated: false, reason: "invalid_envelope" };
  const envelope = validated.envelope;
  const secret = await dependencies.loadSecret(envelope.workerId);
  if (!secret) return { authenticated: false, reason: "unknown_worker" };

  const macRequest: WorkerMacRequest = {
    workerId: envelope.workerId, method: input.method, path: input.path,
    bodySha256: input.bodySha256, timestamp: envelope.timestamp, nonce: envelope.nonce,
  };
  if (!verifyWorkerRequestMac(macRequest, secret, envelope.signature)) {
    return { authenticated: false, reason: "invalid_mac" };
  }
  if (!await dependencies.authorizeScope(envelope.workerId, input.method, input.path, input.bodySha256)) {
    return { authenticated: false, reason: "scope_denied" };
  }
  if (!await dependencies.consumeNonce({ workerId: envelope.workerId, nonce: envelope.nonce, timestamp: envelope.timestamp })) {
    return { authenticated: false, reason: "replay" };
  }
  return { authenticated: true, workerId: envelope.workerId };
}
