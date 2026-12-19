import { describe, expect, it } from "vitest";
import { simulateMockAction, type MockDeployment } from "./mock-adapter";

describe("KINGDOM HOST mock runner protocol", () => {
  it("simulates prepare from pending to queued without running code", () => {
    const result = simulateMockAction({ id: "demo-1", state: "pending" }, "prepare");
    expect(result.adapter).toBe("MOCK");
    expect(result.accepted).toBe(true);
    expect(result.deployment.state).toBe("queued");
    expect(result.message).toContain("No process was started or stopped");
  });

  it("simulates start from queued to starting", () => {
    const result = simulateMockAction({ id: "demo-1", state: "queued" }, "start");
    expect(result.accepted).toBe(true);
    expect(result.deployment.state).toBe("starting");
  });

  it("simulates stop from running to stopping", () => {
    const result = simulateMockAction({ id: "demo-1", state: "running" }, "stop");
    expect(result.accepted).toBe(true);
    expect(result.deployment.state).toBe("stopping");
  });

  it("rejects start from pending and leaves state unchanged", () => {
    const deployment: MockDeployment = { id: "demo-1", state: "pending" };
    const result = simulateMockAction(deployment, "start");
    expect(result.accepted).toBe(false);
    expect(result.deployment.state).toBe("pending");
    expect(result.message).toContain("not valid");
  });

  it("rejects repeated stop from stopped state", () => {
    const result = simulateMockAction({ id: "demo-1", state: "stopped" }, "stop");
    expect(result.accepted).toBe(false);
    expect(result.deployment.state).toBe("stopped");
  });

  it("marks all logs as mock and includes deployment id", () => {
    const result = simulateMockAction({ id: "sample-42", state: "queued" }, "start");
    expect(result.log).toContain("MOCK");
    expect(result.log).toContain("sample-42");
  });
});
