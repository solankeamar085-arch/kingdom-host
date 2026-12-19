/**
 * Safe orchestration boundary for a future sandbox adapter.
 * The adapter is injected by the operator; this module does not spawn processes.
 */
import type { SandboxExecutionRequest } from "./sandbox-executor-contract";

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
const FAILURE_REASONS = new Set(["build_failed", "runtime_failed", "resource_limit", "timeout", "cancelled", "sandbox_unavailable"]);

function validateAdapterResult(value: unknown): SandboxRunResult | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const result = value as Record<string, unknown>;
  if (!Number.isSafeInteger(result.logBytes) || (result.logBytes as number) < 0) return null;
  if ((result.logBytes as number) > MAX_LOG_BYTES) {
    return { kind: "failed", reason: "resource_limit", logBytes: MAX_LOG_BYTES };
  }
  if (result.kind === "completed") {
    if (Object.keys(result).length !== 3 || !Object.hasOwn(result, "exitCode") ||
        !Number.isSafeInteger(result.exitCode) || (result.exitCode as number) < 0 || (result.exitCode as number) > 255) return null;
    return { kind: "completed", exitCode: result.exitCode as number, logBytes: result.logBytes as number };
  }
  if (result.kind === "failed") {
    if (Object.keys(result).length !== 3 || !Object.hasOwn(result, "reason") ||
        typeof result.reason !== "string" || !FAILURE_REASONS.has(result.reason)) return null;
    return { kind: "failed", reason: result.reason as Extract<SandboxRunResult, { kind: "failed" }>["reason"], logBytes: result.logBytes as number } as SandboxRunResult;
  }
  return null;
}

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
    const rawResult: unknown = await input.adapter.execute(validation.request, localController.signal);
    if (input.signal?.aborted) return { kind: "cancelled", reason: "lease_lost" };
    const result = validateAdapterResult(rawResult);
    if (!result) return { kind: "finished", result: { kind: "failed", reason: "runtime_failed", logBytes: 0 } };
    return { kind: "finished", result };
  } catch {
    if (input.signal?.aborted) return { kind: "cancelled", reason: "lease_lost" };
    return { kind: "finished", result: { kind: "failed", reason: "sandbox_unavailable", logBytes: 0 } };
  } finally {
    input.signal?.removeEventListener("abort", forwardAbort);
    localController.abort();
  }
}
