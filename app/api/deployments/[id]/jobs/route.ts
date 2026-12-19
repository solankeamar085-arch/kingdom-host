import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { validateControlRequestBody } from "@/runtime/control-request-body";
import { validateSameOrigin } from "@/runtime/same-origin-check";
import { checkControlRateLimit } from "@/lib/control-rate-limit";

type RouteContext = {
  params: Promise<{ id: string }>;
};

/**
 * Read-only queue status endpoint for the deployment owner.
 * It deliberately does not enqueue or execute runner actions.
 */
export async function GET(_request: Request, context: RouteContext) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id || id.length > 128) {
    return NextResponse.json({ error: "Invalid deployment ID." }, { status: 400 });
  }

  const deployment = await prisma.deployment.findFirst({
    where: { id, userId: session.user.id },
    select: {
      id: true,
      name: true,
      status: true,
      jobs: {
        orderBy: { createdAt: "desc" },
        take: 25,
        select: {
          id: true,
          action: true,
          status: true,
          attempt: true,
          maxAttempts: true,
          availableAt: true,
          leaseUntil: true,
          heartbeatAt: true,
          lastError: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    },
  });

  if (!deployment) {
    return NextResponse.json({ error: "Deployment not found." }, { status: 404 });
  }

  return NextResponse.json({
    deployment: {
      id: deployment.id,
      name: deployment.name,
      status: deployment.status,
    },
    jobs: deployment.jobs,
    runner: {
      available: false,
      message: "Queue status is read-only. Secure runner execution is not connected yet.",
    },
  });
}


/**
 * Stage 1 control-plane endpoint: records an allowlisted request only.
 * It never dispatches work or executes member code.
 */
export async function POST(request: Request, context: RouteContext) {
  const originCheck = validateSameOrigin(request.headers.get("origin"), new URL(request.url).origin);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.error }, { status: originCheck.status });
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  // Use stable authenticated identity only until the production proxy IP source is verified.\n  // Do not trust raw X-Forwarded-For values from an incoming request.\n  const rateLimit = await checkControlRateLimit(session.user.id, null);
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: "Too many control requests. Try again shortly." }, { status: 429, headers: { "Retry-After": String(Math.max(1, Math.ceil((rateLimit.resetAt - Date.now()) / 1000))) } });
  }

  const { id } = await context.params;
  if (!id || id.length > 128) {
    return NextResponse.json({ error: "Invalid deployment ID." }, { status: 400 });
  }

  const key = request.headers.get("idempotency-key");
  if (!key || !/^[a-zA-Z0-9_-]{16,100}$/.test(key)) {
    return NextResponse.json({ error: "A valid Idempotency-Key header is required." }, { status: 400 });
  }

  // Bound the request body before parsing to avoid oversized JSON payloads.
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > 4096) {
    return NextResponse.json({ error: "Request body is too large." }, { status: 413 });
  }

  let bodyText = "";
  if (request.body) {
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        totalBytes += value.byteLength;
        if (totalBytes > 4096) {
          await reader.cancel();
          return NextResponse.json({ error: "Request body is too large." }, { status: 413 });
        }
        chunks.push(value);
      }
    } catch {
      return NextResponse.json({ error: "Unable to read request body." }, { status: 400 });
    }
    const joined = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      joined.set(chunk, offset);
      offset += chunk.byteLength;
    }
    bodyText = new TextDecoder().decode(joined);
  }

  const validation = validateControlRequestBody(bodyText);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: validation.status });
  }
  const action = validation.action;

  const deployment = await prisma.deployment.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true },
  });
  if (!deployment) {
    return NextResponse.json({ error: "Deployment not found." }, { status: 404 });
  }

  const existing = await prisma.runnerJob.findUnique({ where: { idempotencyKey: key } });
  if (existing) {
    if (existing.deploymentId !== id || existing.action !== action) {
      return NextResponse.json({ error: "Idempotency key was already used for a different request." }, { status: 409 });
    }
    return NextResponse.json({ job: existing, execution: "not_connected" }, { status: 200 });
  }

  try {
    const job = await prisma.runnerJob.create({
      data: { deploymentId: id, action, idempotencyKey: key, status: "queued" },
      select: { id: true, deploymentId: true, action: true, status: true, createdAt: true },
    });
    return NextResponse.json({
      job,
      execution: "not_connected",
      message: "Request saved to the queue only. No worker is connected; this action has not been executed.",
    }, { status: 202 });
  } catch (error) {
    // Concurrent retries may race on the unique idempotency key.
    const raced = await prisma.runnerJob.findUnique({ where: { idempotencyKey: key } });
    if (raced && raced.deploymentId === id && raced.action === action) {
      return NextResponse.json({ job: raced, execution: "not_connected" }, { status: 200 });
    }
    throw error;
  }
}
