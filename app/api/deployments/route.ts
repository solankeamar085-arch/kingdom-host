import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { inspectPublicGitHubRepository, normalizePublicGitHubUrl } from "@/lib/github-source";
import { NextResponse } from "next/server";

const ALLOWED_RUNTIMES = ["Node.js", "Python", "Discord.js", "Telegram Bot"] as const;

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > 10_000) {
    return NextResponse.json({ error: "Request body is too large." }, { status: 413 });
  }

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

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid deployment details." }, { status: 400 });
  }

  const data = body as { name?: unknown; runtime?: unknown; sourceUrl?: unknown; sourceCommitSha?: unknown };
  if (typeof data.sourceUrl !== "string" || data.sourceUrl.length > 2048 || typeof data.name !== "string" || data.name.length > 100 || typeof data.runtime !== "string" || data.runtime.length > 40 || typeof data.sourceCommitSha !== "string" || data.sourceCommitSha.length > 64) {
    return NextResponse.json({ error: "One or more deployment fields are missing or too long." }, { status: 400 });
  }
  const inspectedCommitSha = typeof data.sourceCommitSha === "string" ? data.sourceCommitSha.trim() : "";
  const name = typeof data.name === "string" ? data.name.trim() : "";
  const runtime = typeof data.runtime === "string" ? data.runtime : "";
  const sourceUrl = typeof data.sourceUrl === "string" ? data.sourceUrl.trim() : "";

  let normalizedSourceUrl = "";
  try {
    normalizedSourceUrl = normalizePublicGitHubUrl(sourceUrl).url;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid GitHub URL." }, { status: 400 });
  }

  if (name.length < 2 || name.length > 40 || !/^[a-zA-Z0-9 _.-]+$/.test(name)) {
    return NextResponse.json(
      { error: "Project name must be 2–40 characters and use letters, numbers, spaces, dots, underscores or hyphens." },
      { status: 400 },
    );
  }

  if (!ALLOWED_RUNTIMES.includes(runtime as (typeof ALLOWED_RUNTIMES)[number])) {
    return NextResponse.json({ error: "Choose a supported runtime from the allowed list." }, { status: 400 });
  }

  let sourceCommitSha = "";
  try {
    const sourceInspection = await inspectPublicGitHubRepository(normalizedSourceUrl);
    sourceCommitSha = sourceInspection.commitSha;
    if (!/^[a-f0-9]{40}$/i.test(inspectedCommitSha) || inspectedCommitSha !== sourceCommitSha) {
      return NextResponse.json({ error: "Repository changed since inspection. Please inspect it again before reserving." }, { status: 409 });
    }
    if (runtime === "Discord.js" || runtime === "Node.js" || runtime === "Telegram Bot") {
      if (!sourceInspection.hasPackageJson) {
        return NextResponse.json({ error: "This repository has no root package.json. Please choose a compatible Node.js bot/project repository." }, { status: 400 });
      }
    }
    if (runtime === "Python" && !sourceInspection.hasRequirements && !sourceInspection.hasEntryPoint) {
      return NextResponse.json({ error: "This repository does not appear to contain a root Python requirements file or common entry point." }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not verify public GitHub repository." }, { status: 400 });
  }

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  try {
    const deployment = await prisma.deployment.create({
      data: {
        userId: session.user.id,
        name,
        runtime,
        sourceUrl: normalizedSourceUrl,
        sourceCommitSha,
        status: "pending",
        expiresAt,
      },
      select: {
        id: true,
        name: true,
        runtime: true,
        status: true,
        createdAt: true,
        expiresAt: true,
      },
    });

    return NextResponse.json(
      {
        deployment,
        message: "Public GitHub repository metadata and basic file layout checked; link saved and slot reserved. Code is not downloaded, security-audited, or run yet.",
      },
      { status: 201 },
    );
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Your free deployment slot is already used. Only one deployment is allowed per account." },
        { status: 409 },
      );
    }

    console.error("Deployment record creation failed.");
    return NextResponse.json({ error: "Could not create deployment record. Please try again later." }, { status: 500 });
  }
}
