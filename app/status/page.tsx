import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function databaseStatus() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return "Operational";
  } catch {
    return "Unavailable";
  }
}

export default async function StatusPage() {
  const database = await databaseStatus();
  const items = [
    { name: "Website & Dashboard", status: "Operational", detail: "The web interface is being served by the hosting platform." },
    { name: "Database", status: database, detail: "Database connectivity is checked when this page loads." },
    { name: "Secure Runtime Worker", status: "Not connected", detail: "Member projects are not built or executed yet." },
    { name: "Live Metrics & Process Controls", status: "Unavailable", detail: "Live CPU, memory, uptime, network metrics and Start / Stop / Restart are not connected." },
  ];
  return (
    <main style={{ minHeight: "100vh", background: "#080b14", color: "#f5f7ff", padding: "32px 18px", fontFamily: "Arial, sans-serif" }}>
      <div style={{ maxWidth: 850, margin: "0 auto", display: "grid", gap: 20 }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <Link href="/" style={{ color: "#fff", textDecoration: "none", fontWeight: 800, letterSpacing: 1 }}>KINGDOM HOST</Link>
          <Link href="/dashboard" style={{ color: "#8b9cff" }}>Dashboard →</Link>
        </header>
        <section style={{ border: "1px solid #252d43", borderRadius: 18, padding: 26, background: "linear-gradient(135deg, #121a2c, #0d1120)" }}>
          <p style={{ color: "#8b9cff", fontSize: 12, letterSpacing: 2, fontWeight: 700, marginTop: 0 }}>PLATFORM STATUS</p>
          <h1 style={{ fontSize: 30, margin: "8px 0" }}>Service overview</h1>
          <p style={{ color: "#aab4ce" }}>Current connected services and features still under development.</p>
          <p style={{ color: "#e4bd70", fontWeight: 700, marginBottom: 0 }}>Preview / Free Beta · Member code execution is not enabled.</p>
        </section>
        <section style={{ display: "grid", gap: 12 }}>
          {items.map((item) => {
            const color = item.status === "Operational" ? "#78d6a1" : item.status === "Unavailable" ? "#ff9292" : "#e4bd70";
            return (
              <article key={item.name} style={{ border: "1px solid #252d43", borderRadius: 14, padding: 20, background: "#0e1321" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <h2 style={{ fontSize: 18, margin: 0 }}>{item.name}</h2>
                  <span style={{ color, border: "1px solid " + color, borderRadius: 999, padding: "5px 10px", fontSize: 12, fontWeight: 700 }}>{item.status}</span>
                </div>
                <p style={{ color: "#aab4ce", marginBottom: 0 }}>{item.detail}</p>
              </article>
            );
          })}
        </section>
        <p style={{ color: "#7784a3", fontSize: 13 }}>Database status is checked on page load. This is an early preview status page, not a continuous uptime monitor or incident-alert service.</p>
      </div>
    </main>
  );
}
