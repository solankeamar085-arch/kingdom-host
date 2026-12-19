import { auth } from "@/auth";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import CreateDeploymentForm from "./create-deployment-form";
import RunnerQueue from "./runner-queue";
import DeleteDeploymentButton from "./delete-deployment-button";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/dashboard");

  const member = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { deployment: { include: { logs: { orderBy: { createdAt: "desc" }, take: 20 } } } },
  });

  const name = member?.name || session.user.name || "Kingdom Member";
  const email = member?.email || session.user.email || "Email unavailable";
  const deployment = member?.deployment ?? null;
  const sourceCommitUrl = deployment?.sourceUrl && deployment?.sourceCommitSha
    ? `${deployment.sourceUrl.replace(/\\.git$/, "")}/commit/${deployment.sourceCommitSha}`
    : null;

  const panelStyle = { border: "1px solid #252d43", borderRadius: 16, padding: 24, background: "#0e1321" };
  const mutedStyle = { color: "#aab4ce" };
  const smallStyle = { color: "#7784a3", fontSize: 13 };

  return (
    <main style={{ minHeight: "100vh", background: "#080b14", color: "#f5f7ff", padding: "32px 20px", fontFamily: "Arial, sans-serif" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 36 }}>
          <Link href="/" style={{ color: "#fff", textDecoration: "none", fontWeight: 800, letterSpacing: 1 }}>KINGDOM HOST</Link>
          <span style={{ color: "#9ca8c7", fontSize: 14 }}>Member Dashboard</span>
        </header>

        <section style={{ border: "1px solid #252d43", borderRadius: 20, padding: 28, background: "linear-gradient(135deg, #121a2c, #0d1120)", marginBottom: 24 }}>
          <p style={{ color: "#8b9cff", fontSize: 12, letterSpacing: 2, fontWeight: 700, marginTop: 0 }}>YOUR ACCOUNT</p>
          <h1 style={{ fontSize: 30, margin: "8px 0" }}>Welcome, {name}</h1>
          <p style={{ color: "#aab4ce", marginBottom: 0 }}>{email}</p>
        </section>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginBottom: 24 }}>
          <div style={{ border: "1px solid #252d43", borderRadius: 16, padding: 22, background: "#0e1321" }}>
            <p style={{ color: "#aab4ce", marginTop: 0 }}>Free deployment slots</p>
            <h2 style={{ fontSize: 28, margin: "8px 0" }}>{deployment ? "1 / 1 used" : "0 / 1 used"}</h2>
            <p style={{ color: "#7784a3", fontSize: 13, marginBottom: 0 }}>One deployment record maximum per account, enforced by the database.</p>
          </div>
          <div style={{ border: "1px solid #252d43", borderRadius: 16, padding: 22, background: "#0e1321" }}>
            <p style={{ color: "#aab4ce", marginTop: 0 }}>Hosting status</p>
            <h2 style={{ fontSize: 28, margin: "8px 0" }}>{deployment ? "Record saved" : "No deployment"}</h2>
            <p style={{ color: "#7784a3", fontSize: 13, marginBottom: 0 }}>This is your database record status, not a live bot or app process.</p>
          </div>
        </section>

        <section style={{ ...panelStyle, marginBottom: 24 }}>
          <h2 style={{ marginTop: 0 }}>Runtime availability</h2>
          <p style={{ color: "#e4bd70", fontWeight: 700, margin: "8px 0" }}>Runner not connected</p>
          <p style={{ ...mutedStyle, marginBottom: 0 }}>KINGDOM HOST can currently inspect a public GitHub repository and save a deployment record. It cannot build or run member code yet. Start, Stop, and Restart stay disabled until an isolated worker is installed and tested.</p>
        </section>

        <section style={panelStyle}>
          <h2 style={{ marginTop: 0 }}>Your Projects</h2>
          {deployment ? (
            <div style={{ border: "1px solid #252d43", borderRadius: 12, padding: 18, marginTop: 16 }}>
              <h3 style={{ margin: "0 0 10px" }}>{deployment.name}</h3>
              <p style={{ ...mutedStyle, margin: "6px 0" }}>Runtime: {deployment.runtime}</p>
              {deployment.sourceCommitSha && <p style={{ ...mutedStyle, margin: "6px 0" }}>Pinned source commit: {sourceCommitUrl ? <a href={sourceCommitUrl} target="_blank" rel="noreferrer" style={{ color: "#8b9cff", fontFamily: "monospace", overflowWrap: "anywhere" }}>{deployment.sourceCommitSha} ↗</a> : <code>{deployment.sourceCommitSha}</code>}</p>}
              {deployment.sourceUrl && <p style={{ ...mutedStyle, margin: "6px 0" }}>Source: <a href={deployment.sourceUrl} target="_blank" rel="noreferrer" style={{ color: "#8b9cff" }}>{deployment.sourceUrl}</a></p>}
              <p style={{ ...mutedStyle, margin: "6px 0" }}>Record status: {deployment.status}</p>
              <p style={{ ...mutedStyle, margin: "6px 0" }}>Record created: {deployment.createdAt.toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
              <p style={{ ...mutedStyle, margin: "6px 0" }}>Reservation expires: {deployment.expiresAt.toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
              <p style={{ ...smallStyle, marginBottom: 0 }}>Deployment saved in the database. This does not mean the bot is running.</p>
              <p><Link href={`/dashboard/projects/${deployment.id}`} style={{ color: "#8b9cff", fontWeight: 700 }}>Open project details →</Link></p>
              <DeleteDeploymentButton deploymentId={deployment.id} />
            </div>
          ) : (
            <p style={mutedStyle}>No deployment record exists for your account yet. You can inspect a public repository and reserve your slot below.</p>
          )}
          <CreateDeploymentForm />
        </section>

        {deployment && (
          <section style={{ ...panelStyle, marginTop: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <h2 style={{ marginTop: 0, marginBottom: 8 }}>Console</h2>
              <span style={{ color: "#e4bd70", fontSize: 12, border: "1px solid #5d4b2c", borderRadius: 999, padding: "5px 10px" }}>Runner pending integration</span>
            </div>
            <div style={{ background: "#070a10", border: "1px solid #252d43", borderRadius: 12, padding: 16, fontFamily: "monospace", fontSize: 13, minHeight: 100 }}>
              <p style={{ color: "#8b9cff", marginTop: 0 }}>KINGDOM HOST system console</p>
              {deployment.logs.length ? deployment.logs.map((log) => (
                <p key={log.id} style={{ color: log.level === "error" ? "#ff8d8d" : "#aab4ce", margin: "8px 0" }}>
                  [{log.createdAt.toISOString()}] [{log.level.toUpperCase()}] {log.message}
                </p>
              )) : <p style={{ color: "#7784a3" }}>No runner output yet. Saved system log storage is ready; live build/runtime logs will appear after the isolated execution worker is connected.</p>}
              <p style={{ color: "#e4bd70", marginBottom: 0 }}>Start / Stop / Restart are not enabled until the secure runner is installed.</p>
            </div>
          </section>
        )}
        {deployment && <RunnerQueue deploymentId={deployment.id} />}
      </div>
    </main>
  );
}
