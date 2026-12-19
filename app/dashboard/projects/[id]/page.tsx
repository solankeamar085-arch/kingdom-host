import { auth } from "@/auth";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";

export default async function ProjectDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/dashboard");

  const { id } = await params;
  const project = await prisma.deployment.findFirst({
    where: { id, userId: session.user.id },
    include: {
      logs: { orderBy: { createdAt: "desc" }, take: 25 },
      jobs: { orderBy: { createdAt: "desc" }, take: 25 },
    },
  });
  if (!project) notFound();

  const panel = { border: "1px solid #252d43", borderRadius: 16, padding: 22, background: "#0e1321" };
  const muted = { color: "#aab4ce" };
  const sourceCommitUrl = project.sourceUrl && project.sourceCommitSha
    ? `${project.sourceUrl.replace(/\\.git$/, "")}/commit/${project.sourceCommitSha}`
    : null;

  return (
    <main style={{ minHeight: "100vh", background: "#080b14", color: "#f5f7ff", padding: "28px 18px", fontFamily: "Arial, sans-serif" }}>
      <div style={{ maxWidth: 900, margin: "0 auto", display: "grid", gap: 18 }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <Link href="/" style={{ color: "#fff", textDecoration: "none", fontWeight: 800, letterSpacing: 1 }}>KINGDOM HOST</Link>
          <Link href="/dashboard" style={{ color: "#8b9cff" }}>← Back to dashboard</Link>
        </header>
        <section style={panel}>
          <p style={{ color: "#8b9cff", fontSize: 12, letterSpacing: 2, fontWeight: 700, marginTop: 0 }}>PROJECT RECORD</p>
          <h1 style={{ margin: "8px 0", fontSize: 30 }}>{project.name}</h1>
          <p style={muted}>Runtime: {project.runtime}</p>
          <p style={muted}>Database record status: <strong>{project.status}</strong></p>
          <p style={muted}>Created: {project.createdAt.toLocaleString("en-IN")}</p>
          <p style={muted}>Reservation expiry: {project.expiresAt.toLocaleString("en-IN")}</p>
          {project.sourceUrl && <p style={muted}>Repository: <a href={project.sourceUrl} target="_blank" rel="noreferrer" style={{ color: "#8b9cff", overflowWrap: "anywhere" }}>{project.sourceUrl}</a></p>}
          {project.sourceCommitSha && <p style={muted}>Pinned commit: {sourceCommitUrl ? <a href={sourceCommitUrl} target="_blank" rel="noreferrer" style={{ color: "#8b9cff", overflowWrap: "anywhere" }}>{project.sourceCommitSha}</a> : project.sourceCommitSha}</p>}
          <p style={{ color: "#e4bd70", fontWeight: 700 }}>Runner not connected — this project record is not running code.</p>
          <p style={{ ...muted, marginBottom: 0 }}>No live CPU, memory, network, uptime, or process controls are available yet. Queue entries below are records only; they are not executed by a worker.</p>
        </section>
        <section style={panel}>
          <h2 style={{ marginTop: 0 }}>Runner queue history</h2>
          {project.jobs.length ? project.jobs.map((job) => (
            <div key={job.id} style={{ borderTop: "1px solid #252d43", padding: "12px 0" }}>
              <strong>{job.action}</strong> · {job.status}
              <p style={{ ...muted, fontSize: 13, margin: "6px 0" }}>Created: {job.createdAt.toLocaleString("en-IN")} · Attempts: {job.attempt}/{job.maxAttempts}</p>
              {job.lastError && <p style={{ color: "#ff9b9b", fontSize: 13 }}>{job.lastError}</p>}
              <code style={{ color: "#7784a3", fontSize: 12, overflowWrap: "anywhere" }}>{job.id}</code>
            </div>
          )) : <p style={muted}>No runner jobs have been queued for this project.</p>}
        </section>
        <section style={panel}>
          <h2 style={{ marginTop: 0 }}>System log history</h2>
          {project.logs.length ? project.logs.map((log) => (
            <div key={log.id} style={{ borderTop: "1px solid #252d43", padding: "10px 0", fontFamily: "monospace", fontSize: 13 }}>
              <p style={{ color: log.level === "error" ? "#ff8d8d" : "#aab4ce", margin: "4px 0" }}>[{log.createdAt.toLocaleString("en-IN")}] [{log.level.toUpperCase()}] {log.message}</p>
              <span style={{ color: "#7784a3" }}>Source: {log.source}</span>
            </div>
          )) : <p style={muted}>No system log entries saved yet. Live runner output will be available after worker integration.</p>}
        </section>
      </div>
    </main>
  );
}
