import Link from "next/link";

export default function StatusPage() {
  const panel = { border: "1px solid #252d43", borderRadius: 16, padding: 22, background: "#0e1321" };
  const muted = { color: "#aab4ce", lineHeight: 1.7 };
  return (
    <main style={{ minHeight: "100vh", background: "#080b14", color: "#f5f7ff", padding: "32px 20px", fontFamily: "Arial, sans-serif" }}>
      <div style={{ maxWidth: 820, margin: "0 auto" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, marginBottom: 36 }}>
          <Link href="/" style={{ color: "#fff", textDecoration: "none", fontWeight: 800, letterSpacing: 1 }}>KINGDOM HOST</Link>
          <Link href="/dashboard" style={{ color: "#8b9cff" }}>Dashboard ↗</Link>
        </header>
        <p style={{ color: "#8b9cff", fontSize: 12, letterSpacing: 2, fontWeight: 700 }}>SERVICE STATUS</p>
        <h1 style={{ fontSize: 32, margin: "8px 0 12px" }}>Platform readiness</h1>
        <p style={muted}>Honest current capabilities. This page does not claim live uptime or worker health checks.</p>
        <div style={{ display: "grid", gap: 14, marginTop: 28 }}>
          <section style={panel}>
            <h2 style={{ margin: "0 0 10px" }}>Web application</h2>
            <p style={{ color: "#9de0b1", fontWeight: 700, margin: 0 }}>Deployed on Vercel</p>
            <p style={muted}>The website and dashboard frontend are hosted. This is not a live uptime monitor.</p>
          </section>
          <section style={panel}>
            <h2 style={{ margin: "0 0 10px" }}>Member accounts &amp; deployment records</h2>
            <p style={{ color: "#9de0b1", fontWeight: 700, margin: 0 }}>Backend integration present</p>
            <p style={muted}>Authentication and database-backed deployment records are integrated. No public database health check is exposed here.</p>
          </section>
          <section style={panel}>
            <h2 style={{ margin: "0 0 10px" }}>Build &amp; runtime worker</h2>
            <p style={{ color: "#e4bd70", fontWeight: 700, margin: 0 }}>Not connected</p>
            <p style={muted}>Member repositories are not built or executed. Start, Stop, Restart, live console output, and live resource metrics are unavailable.</p>
          </section>
        </div>
        <p style={{ color: "#7784a3", fontSize: 13, marginTop: 28 }}>KINGDOM HOST · Free-only project preview · No paid plans</p>
      </div>
    </main>
  );
}
