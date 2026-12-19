import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

type RouteContext = { params: Promise<{ id: string }> };

/** Owner-only read endpoint for persisted system logs. */
export async function GET(_request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const { id } = await context.params;
  if (!id || id.length > 128) return NextResponse.json({ error: "Invalid deployment ID." }, { status: 400 });

  const deployment = await prisma.deployment.findFirst({
    where: { id, userId: session.user.id },
    select: {
      id: true,
      logs: {
        orderBy: { createdAt: "desc" },
        take: 50,
        select: { id: true, level: true, message: true, source: true, createdAt: true },
      },
    },
  });
  if (!deployment) return NextResponse.json({ error: "Deployment not found." }, { status: 404 });

  return NextResponse.json({
    logs: deployment.logs,
    notice: "Showing saved system logs only. Live worker output is not connected.",
  });
}
