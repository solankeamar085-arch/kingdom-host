"use client";

import { useState } from "react";

type Job = {
  id: string;
  action: string;
  status: string;
  attempt: number;
  maxAttempts: number;
  availableAt: string;
  leaseUntil: string | null;
  heartbeatAt: string | null;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
};

export default function ProjectQueueRefresh({ deploymentId, initialJobs }: { deploymentId: string; initialJobs: Job[] }) {
  const [jobs, setJobs] = useState(initialJobs);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("Showing latest saved queue records.");

  async function refresh() {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(`/api/deployments/${deploymentId}/jobs`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) {
        setNotice(data.error || "Could not refresh queue.");
        return;
      }
      setJobs(data.jobs);
      setNotice(data.runner?.message || "Queue refreshed. No worker execution is connected.");
    } catch {
      setNotice("Network error while refreshing queue.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section style={{ border: "1px solid #252d43", borderRadius: 16, padding: 22, background: "#0e1321" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <h2 style={{ marginTop: 0 }}>Runner queue history</h2>
        <button type="button" onClick={refresh} disabled={busy} style={{ border: "1px solid #6878f5", borderRadius: 10, padding: "9px 14px", background: "#141b31", color: "#cbd2ff", fontWeight: 700 }}>
          {busy ? "Refreshing..." : "Refresh queue"}
        </button>
      </div>
      {jobs.length ? jobs.map((job) => (
        <div key={job.id} style={{ borderTop: "1px solid #252d43", padding: "12px 0" }}>
          <strong>{job.action}</strong> · {job.status}
          <p style={{ color: "#aab4ce", fontSize: 13, margin: "6px 0" }}>Created: {new Date(job.createdAt).toLocaleString("en-IN")} · Attempts: {job.attempt}/{job.maxAttempts}</p>
          {job.heartbeatAt && <p style={{ color: "#7784a3", fontSize: 12 }}>Last heartbeat: {new Date(job.heartbeatAt).toLocaleString("en-IN")}</p>}
          {job.leaseUntil && <p style={{ color: "#7784a3", fontSize: 12 }}>Lease until: {new Date(job.leaseUntil).toLocaleString("en-IN")}</p>}
          {job.lastError && <p style={{ color: "#ff9b9b", fontSize: 13 }}>{job.lastError}</p>}
          <code style={{ color: "#7784a3", fontSize: 12, overflowWrap: "anywhere" }}>{job.id}</code>
        </div>
      )) : <p style={{ color: "#aab4ce" }}>No runner jobs have been queued for this project.</p>}
      <p role="status" style={{ color: "#e4bd70", fontSize: 13, marginBottom: 0 }}>{notice}</p>
      <p style={{ color: "#7784a3", fontSize: 12 }}>Refresh reads the database queue only. It cannot start, stop, or run member code.</p>
    </section>
  );
}
