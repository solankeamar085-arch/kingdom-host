"use client";

import { useState } from "react";

export default function CreateDeploymentForm() {
  const [name, setName] = useState("");
  const [runtime, setRuntime] = useState("Discord.js");
  const [sourceUrl, setSourceUrl] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/deployments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, runtime, sourceUrl }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Could not reserve the deployment slot.");
        return;
      }
      setMessage("GitHub repository saved and slot reserved. Code is not downloaded or running yet. Refresh dashboard to view the record.");
      setName("");
    } catch {
      setMessage("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} style={{ marginTop: 18, display: "grid", gap: 12, maxWidth: 460 }}>
      <label style={{ color: "#aab4ce", fontSize: 14 }}>
        Project name
        <input required minLength={2} maxLength={40} value={name} onChange={(e) => setName(e.target.value)}
          placeholder="My Discord Bot"
          style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 6, padding: 12, borderRadius: 10, border: "1px solid #343b52", background: "#080b14", color: "#f5f7ff" }} />
      </label>
      <label style={{ color: "#aab4ce", fontSize: 14 }}>
        Runtime
        <select value={runtime} onChange={(e) => setRuntime(e.target.value)}
          style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 6, padding: 12, borderRadius: 10, border: "1px solid #343b52", background: "#080b14", color: "#f5f7ff" }}>
          <option>Discord.js</option>
          <option>Telegram Bot</option>
          <option>Node.js</option>
          <option>Python</option>
        </select>
      </label>
      <button disabled={busy} type="submit" style={{ border: 0, borderRadius: 10, padding: "12px 18px", background: busy ? "#343b52" : "#6878f5", color: "#fff", fontWeight: 700 }}>
        {busy ? "Creating record..." : "Reserve Free Deployment Slot"}
      </button>
      {message && <p role="status" style={{ color: "#aab4ce", fontSize: 13 }}>{message}</p>}
      <p style={{ color: "#7784a3", fontSize: 12 }}>Only a public GitHub repository URL is saved at this stage. Private repositories, source download, secret scanning and bot execution are not connected yet.</p>
    </form>
  );
}
