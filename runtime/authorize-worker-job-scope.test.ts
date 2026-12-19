import { describe, expect, it } from "vitest";

const allowedPaths = ["/internal/worker/claim", "/internal/worker/heartbeat", "/internal/worker/ack"];
function validShape(input: { workerId: string; method: string; path: string; jobId: string; deploymentId?: string; action?: string }): boolean {
  if (!/^[A-Z0-9_]{8,80}$/.test(input.workerId) || input.method.toUpperCase() !== "POST" || !allowedPaths.includes(input.path) || !/^[a-zA-Z0-9_-]{8,100}$/.test(input.jobId)) return false;
  // Identity alone is not job authorization; claim remains disabled until
  // persisted worker-to-queue assignment is implemented.
  if (input.path === "/internal/worker/claim") return false;
  if (input.deploymentId && !/^[a-zA-Z0-9_-]{8,100}$/.test(input.deploymentId)) return false;
  if (input.action && !["prepare", "start", "stop", "restart"].includes(input.action)) return false;
  return true;
}
describe("worker job scope request policy", () => {
  it("fails closed for claims even with a valid worker identity and job ID", () => {
    expect(validShape({workerId:"WORKER_ALPHA",method:"POST",path:"/internal/worker/claim",jobId:"job_123456"})).toBe(false);
  });
  it("rejects non-POST and unknown internal routes", () => {
    expect(validShape({workerId:"WORKER_ALPHA",method:"GET",path:"/internal/worker/claim",jobId:"job_123456"})).toBe(false);
    expect(validShape({workerId:"WORKER_ALPHA",method:"POST",path:"/public/claim",jobId:"job_123456"})).toBe(false);
  });
  it("rejects claim route and malformed IDs", () => {
    expect(validShape({workerId:"WORKER_ALPHA",method:"POST",path:"/internal/worker/claim",jobId:"job_123456",deploymentId:"dep_123456"})).toBe(false);
    expect(validShape({workerId:"bad",method:"POST",path:"/internal/worker/ack",jobId:"job_123456"})).toBe(false);
  });
  it("rejects unsupported action", () => {
    expect(validShape({workerId:"WORKER_ALPHA",method:"POST",path:"/internal/worker/ack",jobId:"job_123456",action:"shell"})).toBe(false);
  });
});
