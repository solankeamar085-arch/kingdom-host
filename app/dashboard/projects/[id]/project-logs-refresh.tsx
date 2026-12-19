"use client";

import { useState } from "react";

type LogEntry = { id: string; level: string; message: string; source: string; createdAt: string };

export default function ProjectLogsRefresh({ deploymentId, initialLogs }: { deploymentId: string; initialLogs: LogEntry[] }) {
  const [logs, setLogs] = useState(initialLogs);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("Showing saved system logs.");

  async function refresh() {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(`/api/deployments/${deploymentId}/logs`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) {
        setNotice(data.error || "Could not refresh logs.");
        return;
      }
      setLogs(data.logs);
      setNotice(data.notice || "Logs refreshed.");
    } catch {
      setNotice("Network error while refreshing logs.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section style={{ border: "1px solid #252d43", borderRadius: 16, padding: 22, background: "#0e1321" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <h2 style={{ marginTop: 0 }}>System log history</h2>
        <button type="button" onClick={refresh} disabled={busy} style={{ border: "1px solid #6878f5", borderRadius: 10, padding: "9px 14px", background: "#141b31", color: "#cbd2ff", fontWeight: 700 }}>
          {busy ? "Refreshing..." : "Refresh logs"}
        </button>
      </div>
      {logs.length ? logs.map((log) => (
        <div key={log.id} style={{ borderTop: "1px solid #252d43", padding: "10px 0", fontFamily: "monospace", fontSize: 13 }}>
          <p style={{ color: log.level === "error" ? "#ff8d8d" : "#aab4ce", margin: "4px 0" }}>[{new Date(log.createdAt).toLocaleString("en-IN")}] [{log.level.toUpperCase()}] {log.message}</p>
          <span style={{ color: "#7784a3" }}>Source: {log.source}</span>
        </div>
      )) : <p style={{ color: "#aab4ce" }}>No saved system logs yet.</p>}
      <p role="status" style={{ color: "#e4bd70", fontSize: 13, marginBottom: 0 }}>{notice}</p>
      <p style={{ color: "#7784a3", fontSize: 12 }}>This refresh reads database logs only. It does not show live console output until a worker is connected.</p>
    </section>
  );
}
