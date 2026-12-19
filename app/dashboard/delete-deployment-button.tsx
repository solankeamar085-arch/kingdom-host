"use client";

import { useState } from "react";

export default function DeleteDeploymentButton({ deploymentId }: { deploymentId: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function removeReservation() {
    if (!window.confirm("Delete this saved deployment reservation? This removes its record, logs, and queued job metadata. It does not stop any running bot because the runner is not connected.")) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/deployments/${encodeURIComponent(deploymentId)}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Could not delete reservation.");
        return;
      }
      window.location.reload();
    } catch {
      setMessage("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ marginTop: 18 }}>
      <button type="button" onClick={removeReservation} disabled={busy}
        style={{ border: "1px solid #8b4545", borderRadius: 10, padding: "10px 14px", background: "#211117", color: "#ffb8b8", fontWeight: 700 }}>
        {busy ? "Deleting reservation..." : "Delete Reservation"}
      </button>
      <p style={{ color: "#7784a3", fontSize: 12 }}>Deletes this saved record and frees your one deployment slot. This is not a runtime stop command.</p>
      {message && <p role="status" style={{ color: "#ffb8b8", fontSize: 13 }}>{message}</p>}
    </div>
  );
}
