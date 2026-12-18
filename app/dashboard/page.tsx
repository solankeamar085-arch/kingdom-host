import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login?callbackUrl=/dashboard");
  }

  const name = session.user.name || "Kingdom Member";
  const email = session.user.email || "Email unavailable";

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
            <h2 style={{ fontSize: 28, margin: "8px 0" }}>0 / 1 used</h2>
            <p style={{ color: "#7784a3", fontSize: 13, marginBottom: 0 }}>One free slot per account. Deployment creation is not enabled yet.</p>
          </div>
          <div style={{ border: "1px solid #252d43", borderRadius: 16, padding: 22, background: "#0e1321" }}>
            <p style={{ color: "#aab4ce", marginTop: 0 }}>Hosting status</p>
            <h2 style={{ fontSize: 28, margin: "8px 0" }}>Setup in progress</h2>
            <p style={{ color: "#7784a3", fontSize: 13, marginBottom: 0 }}>Runtime hosting and live resource metrics are not connected yet.</p>
          </div>
        </section>

        <section style={{ border: "1px solid #252d43", borderRadius: 16, padding: 24, background: "#0e1321" }}>
          <h2 style={{ marginTop: 0 }}>Your Projects</h2>
          <p style={{ color: "#aab4ce" }}>Your project list will appear here after deployment management is connected.</p>
          <button disabled style={{ border: 0, borderRadius: 10, padding: "12px 18px", background: "#343b52", color: "#aab4ce", fontWeight: 700, cursor: "not-allowed" }}>Create Deployment — Coming Soon</button>
        </section>
      </div>
    </main>
  );
}
