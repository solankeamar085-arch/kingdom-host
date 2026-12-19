import { describe, expect, it } from "vitest";
import { parseWorkerBootstrapConfig, readWorkerBootstrapConfig } from "./worker-bootstrap-config";

const valid = {
  workerId: "KINGDOM_WORKER_01",
  controlPlaneUrl: "https://kingdom-host.example",
  sharedSecret: "a".repeat(32),
  concurrency: "2",
  pollIntervalMs: "5000",
};

describe("worker bootstrap config", () => {
  it("accepts bounded valid settings", () => {
    const config = parseWorkerBootstrapConfig(valid);
    expect(config.workerId).toBe(valid.workerId);
    expect(config.controlPlaneUrl.protocol).toBe("https:");
    expect(config.concurrency).toBe(2);
    expect(config.pollIntervalMs).toBe(5000);
    expect(config.sharedSecret).toBe(valid.sharedSecret);
  });

  it("rejects invalid worker IDs", () => {
    expect(() => parseWorkerBootstrapConfig({ ...valid, workerId: "worker-1" })).toThrow(/WORKER_ID/);
  });

  it("rejects non-HTTPS and URLs with embedded credentials", () => {
    expect(() => parseWorkerBootstrapConfig({ ...valid, controlPlaneUrl: "http://host.example" })).toThrow(/HTTPS/);
    expect(() => parseWorkerBootstrapConfig({ ...valid, controlPlaneUrl: "https://user:pass@host.example" })).toThrow(/credentials/);
  });

  it("rejects short secrets without exposing them", () => {
    expect(() => parseWorkerBootstrapConfig({ ...valid, sharedSecret: "tiny" })).toThrow(/32 characters/);
  });

  it("rejects concurrency outside 1–4", () => {
    expect(() => parseWorkerBootstrapConfig({ ...valid, concurrency: "5" })).toThrow(/1 to 4/);
    expect(() => parseWorkerBootstrapConfig({ ...valid, concurrency: "1.5" })).toThrow(/1 to 4/);
  });

  it("rejects unsafe poll intervals", () => {
    expect(() => parseWorkerBootstrapConfig({ ...valid, pollIntervalMs: "100" })).toThrow(/1000 to 30000/);
  });

  it("reads environment config without accepting missing values", () => {
    expect(() => readWorkerBootstrapConfig({})).toThrow(/WORKER_ID/);
    expect(readWorkerBootstrapConfig({
      WORKER_ID: valid.workerId,
      CONTROL_PLANE_URL: valid.controlPlaneUrl,
      WORKER_SECRET: valid.sharedSecret,
    }).concurrency).toBe(1);
  });
});
