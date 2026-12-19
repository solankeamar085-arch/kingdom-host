import { prisma } from "@/lib/prisma";

type RunnerQueueProps = { deploymentId: string };

export default async function RunnerQueue({ deploymentId }: RunnerQueueProps) {
  const jobs = await prisma.runnerJob.findMany({
    where: { deploymentId },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      id: true,
      action: true,
      status: true,
      attempt: true,
      maxAttempts: true,
      createdAt: true,
      lastError: true,
    },
  });

  return (
    <section style={{ border: "1px solid #252d43", borderRadius: 16, padding: 24, background: "#0e1321", marginTop: 24 }}>
      <h2 style={{ marginTop: 0 }}>Runner Queue</h2>
      <p style={{ color: "#aab4ce" }}>Recent queue records for this deployment. The secure execution worker is not connected yet.</p>
      {jobs.length ? jobs.map((job) => (
        <div key={job.id} style={{ border: "1px solid #252d43", borderRadius: 10, padding: 14, marginTop: 12 }}>
          <strong>{job.action}</strong>
          <p style={{ color: "#aab4ce", margin: "6px 0" }}>Status: {job.status} · Attempts: {job.attempt}/{job.maxAttempts}</p>
          <p style={{ color: "#7784a3", fontSize: 13 }}>Created: {job.createdAt.toISOString()}</p>
          {job.lastError && <p style={{ color: "#ff8d8d", fontSize: 13 }}>Latest error: {job.lastError}</p>}
        </div>
      )) : <p style={{ color: "#7784a3", fontSize: 13 }}>No queue jobs yet.</p>}
      <p style={{ color: "#e4bd70", fontSize: 13, marginBottom: 0 }}>Queue history only — this does not indicate a running bot.</p>
    </section>
  );
}
