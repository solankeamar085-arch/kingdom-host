import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 20;

export type RateLimitResult = { allowed: true; remaining: number; resetAt: number } | { allowed: false; remaining: 0; resetAt: number };

/**
 * Persistent per-user throttle for serverless deployments.
 * Uses a fixed 60-second bucket and a database atomic increment.
 * The identifier is hashed before storage; raw IP/user key is not saved.
 */
export async function checkControlRateLimit(userId: string, clientIp: string | null, now = Date.now()): Promise<RateLimitResult> {
  const windowStart = Math.floor(now / WINDOW_MS) * WINDOW_MS;
  const resetAt = windowStart + WINDOW_MS;
  const identity = createHash("sha256").update(userId + ":" + (clientIp ?? "unknown")).digest("hex");
  const id = "control:" + identity + ":" + windowStart;

  const bucket = await prisma.apiRateLimitBucket.upsert({
    where: { id },
    create: { id, count: 1, windowStart: new Date(windowStart), expiresAt: new Date(resetAt + WINDOW_MS) },
    update: { count: { increment: 1 } },
    select: { count: true },
  });

  if (bucket.count > MAX_REQUESTS) return { allowed: false, remaining: 0, resetAt };
  return { allowed: true, remaining: MAX_REQUESTS - bucket.count, resetAt };
}
