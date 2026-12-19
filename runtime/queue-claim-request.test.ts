import { describe, expect, it } from "vitest";
import { validateQueueClaimRequest } from "./queue-claim-request";

describe("validateQueueClaimRequest", () => {
  it.each([{ leaseSeconds: 15 }, { leaseSeconds: 120 }])("accepts valid bounded lease", (body) => {
    expect(validateQueueClaimRequest(body)).toEqual({ ok: true, value: body });
  });

  it.each([
    null, [], "text", {},
    { leaseSeconds: 14 }, { leaseSeconds: 121 }, { leaseSeconds: 30.5 },
    { leaseSeconds: "30" }, { leaseSeconds: true },
    { leaseSeconds: 30, jobId: "job_123456" },
    { leaseSeconds: 30, deploymentId: "deploy_123456" },
    { leaseSeconds: 30, action: "start" },
    { leaseSeconds: 30, source: "https://example.invalid" },
    { leaseSeconds: 30, command: "run" },
    { leaseSeconds: 30, env: { TOKEN: "secret" } },
    { leaseSeconds: 30, limits: { cpu: 100 } },
  ])("rejects invalid or caller-selected job data", (body) => {
    expect(validateQueueClaimRequest(body)).toEqual({ ok: false });
  });
});
