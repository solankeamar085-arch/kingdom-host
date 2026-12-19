import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { checkControlRateLimit } from "@/lib/control-rate-limit";

export async function POST(request: Request) {
  // IP-based signup throttling is disabled until the trusted proxy source is verified.
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > 8_000) {
    return NextResponse.json({ error: "Request body too large." }, { status: 413 });
  }

  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid registration details." }, { status: 400 });
    }

    const data = body as { name?: unknown; email?: unknown; password?: unknown };
    if (typeof data.name !== "string" || typeof data.email !== "string" || typeof data.password !== "string") {
      return NextResponse.json({ error: "Name, email aur password sahi format mein enter karein." }, { status: 400 });
    }

    const name = data.name.trim();
    const email = data.email.trim().toLowerCase();
    const password = data.password;

    if (name.length < 2 || name.length > 40) {
      return NextResponse.json({ error: "Username 2–40 characters ka hona chahiye." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return NextResponse.json({ error: "Valid email address enter karein." }, { status: 400 });
    }
    const rateLimit = await checkControlRateLimit("register:" + email, null);
    if (!rateLimit.allowed) {
      return NextResponse.json({ error: "Too many signup attempts for this email. Try again shortly." }, { status: 429, headers: { "Retry-After": String(Math.max(1, Math.ceil((rateLimit.resetAt - Date.now()) / 1000))) } });
    }
    if (password.length < 8 || password.length > 72) {
      return NextResponse.json({ error: "Password 8–72 characters ka hona chahiye." }, { status: 400 });
    }
    if (await prisma.user.findUnique({ where: { email } })) {
      return NextResponse.json({ error: "Is email se account pehle se maujood hai." }, { status: 409 });
    }

    await prisma.user.create({
      data: { name, email, passwordHash: await bcrypt.hash(password, 12) },
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Account create nahi hua. Dobara try karein." }, { status: 500 });
  }
}
