/**
 * Safe orchestration boundary for a future sandbox adapter.
 * The adapter is injected by the operator; this module does not spawn processes.
 */
import { validateSandboxExecutionRequest, type SandboxExecutionRequest } from "./sandbox-executor-contract";

export type SandboxRunResult =
  | { kind: "completed"; exitCode: number; logBytes: number }
  | { kind: "failed"; reason: "build_failed" | "runtime_failed" | "resource_limit" | "timeout" | "cancelled" | "sandbox_unavailable"; logBytes: number };

export type SandboxAdapter = {
  execute: (request: SandboxExecutionRequest, signal: AbortSignal) => Promise<SandboxRunResult>;
};

export type SandboxSupervisorResult =
  | { kind: "rejected"; reason: "invalid_request" | "adapter_missing" }
  | { kind: "finished"; result: SandboxRunResult }
  | { kind: "cancelled"; reason: "lease_lost" | "operator_stop" };

const MAX_LOG_BYTES = 64 * 1024;

/**
 * Validates the request and supplies cancellation to a separately hardened
 * adapter. The adapter must enforce isolation and quotas at OS/container level.
 */
export async function superviseSandboxRequest(input: {
  request: unknown;
  adapter?: SandboxAdapter;
  signal?: AbortSignal;
}): Promise<SandboxSupervisorResult> {
  const { validateSandboxExecutionRequest } = await import("./sandbox-executor-contract");
  const validation = validateSandboxExecutionRequest(input.request);
  if (!validation.ok) return { kind: "rejected", reason: "invalid_request" };
  if (!input.adapter) return { kind: "rejected", reason: "adapter_missing" };
  if (input.signal?.aborted) return { kind: "cancelled", reason: "lease_lost" };

  const localController = new AbortController();
  const forwardAbort = () => localController.abort();
  input.signal?.addEventListener("abort", forwardAbort, { once: true });
  try {
    const result = await input.adapter.execute(validation.request, localController.signal);
    if (input.signal?.aborted) return { kind: "cancelled", reason: "lease_lost" };
    if (!Number.isSafeInteger(result.logBytes) || result.logBytes < 0 || result.logBytes > MAX_LOG_BYTES)
      return { kind: "finished", result: { kind: "failed", reason: "resource_limit", logBytes: MAX_LOG_BYTES } };
    if (result.kind === "completed" && (!Number.isSafeInteger(result.exitCode) || result.exitCode < 0 || result.exitCode > 255))
      return { kind: "finished", result: { kind: "failed", reason: "runtime_failed", logBytes: result.logBytes } };
    return { kind: "finished", result };
  } catch {
    if (input.signal?.aborted) return { kind: "cancelled", reason: "lease_lost" };
    return { kind: "finished", result: { kind: "failed", reason: "sandbox_unavailable", logBytes: 0 } };
  } finally {
    input.signal?.removeEventListener("abort", forwardAbort);
    localController.abort();
  }
}
