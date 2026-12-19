"use client";

import { useState } from "react";

type Inspection = {
  owner: string;
  repository: string;
  defaultBranch: string;
  commitSha: string;
  fileCount: number;
  truncated: boolean;
  rootFiles: string[];
  hasPackageJson: boolean;
  hasRequirements: boolean;
  hasEntryPoint: boolean;
};

export default function CreateDeploymentForm() {
  const [name, setName] = useState("");
  const [runtime, setRuntime] = useState("Discord.js");
  const [sourceUrl, setSourceUrl] = useState("");
  const [message, setMessage] = useState("");
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [busy, setBusy] = useState(false);
  const [inspecting, setInspecting] = useState(false);

  async function inspectSource() {
    setInspecting(true);
    setMessage("");
    setInspection(null);
    try {
      const response = await fetch("/api/deployments/inspect-source", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceUrl }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Could not inspect this repository.");
        return;
      }
      setInspection(result.inspection);
      setMessage(result.notice);
    } catch {
      setMessage("Network error while checking GitHub. Please try again.");
    } finally {
      setInspecting(false);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!inspection) {
      setMessage("Inspect the repository first.");
      return;
    }
    const confirmed = window.confirm(
      "Reserve your only free slot for this repository? This creates a database record only. It does not download, build, or run your bot. The reservation currently expires in 7 days."
    );
    if (!confirmed) return;

    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/deployments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, runtime, sourceUrl, sourceCommitSha: inspection.commitSha }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Could not reserve the deployment slot.");
        return;
      }
      setMessage(result.message || "Repository checked and slot reserved. Refresh dashboard to view the record.");
      setName("");
    } catch {
      setMessage("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const inputStyle = { display: "block", width: "100%", boxSizing: "border-box" as const, marginTop: 6, padding: 12, borderRadius: 10, border: "1px solid #343b52", background: "#080b14", color: "#f5f7ff" };

  return (
    <form onSubmit={submit} style={{ marginTop: 18, display: "grid", gap: 12, maxWidth: 460 }}>
      <h3 style={{ marginBottom: 0 }}>Reserve your free project slot</h3>
      <p style={{ color: "#aab4ce", fontSize: 13, marginTop: 0 }}>This saves one project record to your account. It is not a live deployment, and reserving it uses your account&apos;s single free slot.</p>
      <label style={{ color: "#aab4ce", fontSize: 14 }}>
        Project name
        <input required minLength={2} maxLength={40} value={name} onChange={(e) => setName(e.target.value)}
          placeholder="My Discord Bot" style={inputStyle} />
      </label>
      <label style={{ color: "#aab4ce", fontSize: 14 }}>
        Runtime
        <select value={runtime} onChange={(e) => { setRuntime(e.target.value); setInspection(null); }} style={inputStyle}>
          <option>Discord.js</option>
          <option>Telegram Bot</option>
          <option>Node.js</option>
          <option>Python</option>
        </select>
        <span style={{ display: "block", marginTop: 6, color: "#7784a3", fontSize: 12 }}>Choose the language/framework your repository is built with. This selection is recorded only; no runtime is installed yet.</span>
      </label>
      <label style={{ color: "#aab4ce", fontSize: 14 }}>
        Public GitHub repository URL
        <input required type="url" value={sourceUrl} onChange={(e) => { setSourceUrl(e.target.value); setInspection(null); }}
          placeholder="https://github.com/owner/repository" style={inputStyle} />
        <span style={{ display: "block", marginTop: 6, color: "#7784a3", fontSize: 12 }}>Repository must be public and accessible without signing in. Private repositories and bot tokens in source code are not supported.</span>
      </label>
      <button type="button" disabled={inspecting || busy} onClick={inspectSource}
        style={{ border: "1px solid #6878f5", borderRadius: 10, padding: "12px 18px", background: "#141b31", color: "#cbd2ff", fontWeight: 700 }}>
        {inspecting ? "Checking GitHub..." : "Inspect Public Repository"}
      </button>
      {inspection && (
        <div style={{ border: "1px solid #303a55", borderRadius: 10, padding: 14, color: "#aab4ce", fontSize: 13 }}>
          <strong style={{ color: "#f5f7ff" }}>{inspection.owner}/{inspection.repository}</strong>
          <p>Default branch: {inspection.defaultBranch}</p>
          <p>Commit pinned: {inspection.commitSha}</p>
          <p>Files found: {inspection.fileCount}{inspection.truncated ? " (GitHub file listing truncated)" : ""}</p>
          <p>Root package.json: {inspection.hasPackageJson ? "Found" : "Not found"}</p>
          <p>Python requirements.txt: {inspection.hasRequirements ? "Found" : "Not found"}</p>
          <p>Common entry file: {inspection.hasEntryPoint ? "Found" : "Not found"}</p>
          <p style={{ marginBottom: 0 }}>Root files: {inspection.rootFiles.join(", ") || "None listed"}</p>
        </div>
      )}
      <button disabled={busy || inspecting || !inspection} type="submit" style={{ border: 0, borderRadius: 10, padding: "12px 18px", background: busy ? "#343b52" : "#6878f5", color: "#fff", fontWeight: 700 }}>
        {busy ? "Verifying and reserving..." : inspection ? "Reserve Free Deployment Slot" : "Inspect Repository First"}
      </button>
      {message && <p role="status" style={{ color: "#aab4ce", fontSize: 13 }}>{message}</p>}
      <p style={{ color: "#7784a3", fontSize: 12 }}>Inspection checks public repository metadata and file names only. It does not download, audit, or run code, and cannot guarantee safety. Actual bot execution is not connected yet. If the repository URL or runtime changes, inspect it again before reserving.</p>
    </form>
  );
}
