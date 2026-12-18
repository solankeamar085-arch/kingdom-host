import { auth } from "@/auth";
import { inspectPublicGitHubRepository } from "@/lib/github-source";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const sourceUrl = body && typeof body === "object" && "sourceUrl" in body && typeof body.sourceUrl === "string"
    ? body.sourceUrl.trim()
    : "";
  if (!sourceUrl) return NextResponse.json({ error: "Enter a GitHub repository URL." }, { status: 400 });

  try {
    const inspection = await inspectPublicGitHubRepository(sourceUrl);
    return NextResponse.json({
      inspection,
      notice: "This checks public repository metadata and file names only. It does not download, audit, or run the code, and cannot guarantee that the project is safe.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Repository inspection failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
