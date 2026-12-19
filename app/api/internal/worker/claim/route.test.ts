import { beforeEach, describe, expect, it, vi } from "vitest";

const { authenticate, authorize, claim } = vi.hoisted(() => ({
  authenticate: vi.fn(),
  authorize: vi.fn(),
  claim: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("../../../../../runtime/authenticate-worker-request", () => ({
  authenticateWorkerRequest: authenticate,
}));
vi.mock("../../../../../runtime/worker-auth-dependencies", () => ({
  createWorkerAuthDependencies: (scope: unknown) => ({ scope }),
}));
vi.mock("../../../../../runtime/authorize-queue-claim-worker", () => ({
  authorizeQueueClaimWorker: authorize,
}));
vi.mock("../../../../../runtime/claim-next-runner-job", () => ({
  claimNextRunnerJob: claim,
}));

import { POST } from "./route";

const workerId = "WORKER_123456";
const validBody = JSON.stringify({ leaseSeconds: 30 });

beforeEach(() => {
  authenticate.mockReset();
  authorize.mockReset();
  claim.mockReset();
});

describe("POST /internal/worker/claim", () => {
  it("rejects an oversized actual stream body before authentication", async () => {
    const request = new Request("https://kingdom.test/internal/worker/claim", {
      method: "POST",
      body: "x".repeat(4097),
    });
    const response = await POST(request);
    expect(response.status).toBe(413);
    expect(authenticate).not.toHaveBeenCalled();
    expect(claim).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON before authentication", async () => {
    const request = new Request("https://kingdom.test/internal/worker/claim", {
      method: "POST",
      body: "{bad",
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
    expect(authenticate).not.toHaveBeenCalled();
  });

  it("rejects invalid claim fields before authentication", async () => {
    const request = new Request("https://kingdom.test/internal/worker/claim", {
      method: "POST",
      body: JSON.stringify({ leaseSeconds: 30, jobId: "chosen-by-client" }),
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
    expect(authenticate).not.toHaveBeenCalled();
  });

  it("does not claim a job when worker authentication fails", async () => {
    authenticate.mockResolvedValue({ authenticated: false, reason: "invalid_mac" });
    const request = new Request("https://kingdom.test/internal/worker/claim", {
      method: "POST",
      headers: {
        "x-kingdom-worker-id": workerId,
        "x-kingdom-worker-timestamp": "2026-12-19T12:00:00.000Z",
        "x-kingdom-worker-nonce": "nonce_123456789012",
        "x-kingdom-worker-signature": "invalid",
      },
      body: validBody,
    });
    const response = await POST(request);
    expect(response.status).toBe(401);
    expect(claim).not.toHaveBeenCalled();
  });

  it("passes authenticated worker identity and lease duration to the atomic claim", async () => {
    authenticate.mockResolvedValue({ authenticated: true, workerId });
    claim.mockResolvedValue({
      ok: true,
      job: { id: "job_123456", leaseWorkerId: workerId, fencingToken: 1 },
    });
    const request = new Request("https://kingdom.test/internal/worker/claim", {
      method: "POST",
      headers: {
        "x-kingdom-worker-id": workerId,
        "x-kingdom-worker-timestamp": "2026-12-19T12:00:00.000Z",
        "x-kingdom-worker-nonce": "nonce_123456789012",
        "x-kingdom-worker-signature": "signature",
      },
      body: validBody,
    });
    const response = await POST(request);
    expect(response.status).toBe(200);
    expect(claim).toHaveBeenCalledWith({ authenticatedWorkerId: workerId, leaseSeconds: 30 });
    expect(await response.json()).toEqual({
      job: { id: "job_123456", leaseWorkerId: workerId, fencingToken: 1 },
    });
  });
});
