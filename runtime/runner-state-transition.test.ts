import { describe, expect, it } from "vitest";
import {
  isRunnerState,
  validateRunnerStateTransition,
} from "./runner-state-transition";

describe("runner state transition policy", () => {
  it("recognizes only known states", () => {
    expect(isRunnerState("queued")).toBe(true);
    expect(isRunnerState("running")).toBe(true);
    expect(isRunnerState("admin")).toBe(false);
    expect(isRunnerState(null)).toBe(false);
  });

  it("allows the normal prepare/start/stop lifecycle", () => {
    const path = ["queued", "preparing", "ready", "starting", "running", "stopping", "stopped"];
    for (let i = 0; i < path.length - 1; i += 1) {
      expect(validateRunnerStateTransition(path[i], path[i + 1])).toEqual({ valid: true });
    }
  });

  it("allows a retry from stopped or failed to queued/starting only as specified", () => {
    expect(validateRunnerStateTransition("stopped", "starting")).toEqual({ valid: true });
    expect(validateRunnerStateTransition("failed", "queued")).toEqual({ valid: true });
    expect(validateRunnerStateTransition("failed", "running").valid).toBe(false);
  });

  it("rejects skipping lifecycle steps", () => {
    expect(validateRunnerStateTransition("queued", "running").valid).toBe(false);
    expect(validateRunnerStateTransition("preparing", "starting").valid).toBe(false);
    expect(validateRunnerStateTransition("running", "ready").valid).toBe(false);
  });

  it("rejects resurrection from cancelled and unknown states", () => {
    expect(validateRunnerStateTransition("cancelled", "queued").valid).toBe(false);
    expect(validateRunnerStateTransition("unknown", "running").valid).toBe(false);
    expect(validateRunnerStateTransition("running", "unknown").valid).toBe(false);
  });

  it("treats repeated same-state acknowledgments as idempotent", () => {
    expect(validateRunnerStateTransition("running", "running")).toEqual({ valid: true });
  });
});
