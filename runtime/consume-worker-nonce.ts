import "server-only";
import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

/**
 * Atomic one-time nonce consumption. Invoke only after envelope freshness,
 * worker identity, HMAC, and job/deployment authorization have passed.
 * Database uniqueness prevents concurrent requests from reusing a nonce.
 */
export async function consumeWorkerNonce(input: {
  workerId: string;
  nonce: string;
  timestamp: string;
}): Promise<boolean> {
  if (!/^[a-zA-Z0-9_-]{8,100}$/.test(input.workerId) ||
      !/^[a-fA-F0-9]{32,128}$/.test(input.nonce) ||
      !Number.isFinite(Date.parse(input.timestamp)) ||
      new Date(Date.parse(input.timestamp)).toISOString() !== input.timestamp) {
    return false;
  }

  const key = createHash("sha256")
    .update(input.workerId + ":" + input.nonce.toLowerCase(), "utf8")
    .digest("hex");
  const expiresAt = new Date(Date.parse(input.timestamp) + 60_000);

  try {
    await prisma.workerNonce.create({
      data: { id: key, workerId: input.workerId, expiresAt },
    });
    return true;
  } catch (error) {
    // Prisma unique-key conflict (P2002) means this nonce was already consumed.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return false;
    }
    throw error;
  }
}
