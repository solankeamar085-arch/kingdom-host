import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import CreateDeploymentForm from "./create-deployment-form";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/dashboard");

  const member = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { deployment: true },
  });

  const name = member?.name || session.user.name || "Kingdom Member";
  const email = member?.email || session.user.email || "Email unavailable";
  const deployment = member?.deployment ?? null;

  return (
    <main style={{ minHeight: "100vh", background: "#080b14", color: "#f5f7ff", padding: "32px 20px", fontFamily: "Arial, sans-serif" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 36 }}>
          <a href="/" style={{ color: "#fff", textDecoration: "none", fontWeight: 800, letterSpacing: 1 }}>KINGDOM HOST</a>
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
            <h2 style={{ fontSize: 28, margin: "8px 0" }}>{deployment ? deployment.status : "No deployment"}</h2>
            <p style={{ color: "#7784a3", fontSize: 13, marginBottom: 0 }}>Deployment records are database-backed; runtime hosting and live resource metrics are not connected.</p>
          </div>
        </section>

        <section style={{ border: "1px solid #252d43", borderRadius: 16, padding: 24, background: "#0e1321" }}>
          <h2 style={{ marginTop: 0 }}>Your Projects</h2>
          {deployment ? (
            <div style={{ border: "1px solid #252d43", borderRadius: 12, padding: 18, marginTop: 16 }}>
              <h3 style={{ margin: "0 0 10px" }}>{deployment.name}</h3>
              <p style={{ color: "#aab4ce", margin: "6px 0" }}>Runtime: {deployment.runtime}</p>
              {deployment.sourceUrl && <p style={{ color: "#aab4ce", margin: "6px 0" }}>Source: <a href={deployment.sourceUrl} target="_blank" rel="noreferrer" style={{ color: "#8b9cff" }}>{deployment.sourceUrl}</a></p>}
              <p style={{ color: "#aab4ce", margin: "6px 0" }}>Status: {deployment.status}</p>
              <p style={{ color: "#7784a3", fontSize: 13, marginBottom: 0 }}>Slot reserved in database. Actual bot/app execution is not enabled yet.</p>
            </div>
          ) : (
            <p style={{ color: "#aab4ce" }}>No deployment record exists for your account yet. You can save a public GitHub repository and reserve your slot; code execution is not enabled yet.</p>
          )}
          <CreateDeploymentForm />
        </section>
      </div>
    </main>
  );
}
