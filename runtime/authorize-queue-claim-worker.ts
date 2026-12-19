import "server-only";
import { prisma } from "../lib/prisma";

/**
 * A worker may claim queue jobs only when an operator has enrolled it in the
 * database and explicitly enabled queue claiming. HMAC proves identity; this
 * persisted row grants the narrowly scoped claim permission.
 */
export async function authorizeQueueClaimWorker(input: {
  workerId: string;
  method: string;
  path: string;
}): Promise<boolean> {
  if (!/^[A-Z0-9_]{8,80}$/.test(input.workerId) ||
      input.method.toUpperCase() !== "POST" ||
      input.path !== "/internal/worker/claim") return false;

  try {
    const worker = await prisma.workerRegistry.findUnique({
      where: { id: input.workerId },
      select: { enabled: true, canClaimJobs: true },
    });
    return worker?.enabled === true && worker.canClaimJobs === true;
  } catch {
    // Enrollment lookup failures must deny, never permit, a claim.
    return false;
  }
}
