import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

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
