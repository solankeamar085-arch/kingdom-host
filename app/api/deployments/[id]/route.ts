import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

/** Deletes only the signed-in owner's saved reservation. No code is executed. */
export async function DELETE(_request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id || id.length > 128) {
    return NextResponse.json({ error: "Invalid deployment ID." }, { status: 400 });
  }

  const owned = await prisma.deployment.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true },
  });
  if (!owned) {
    return NextResponse.json({ error: "Deployment not found." }, { status: 404 });
  }

  try {
    await prisma.deployment.delete({ where: { id: owned.id } });
    return NextResponse.json({ message: "Deployment reservation deleted. Your free slot is available again." });
  } catch {
    return NextResponse.json({ error: "Could not delete the reservation. Please try again." }, { status: 500 });
  }
}
