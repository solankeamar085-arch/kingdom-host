/**
 * KINGDOM HOST — deterministic mock runner adapter.
 *
 * SAFETY: This module only simulates runner state transitions.
 * It does not download, build, spawn, or execute project code.
 * Do not connect it to customer-facing Start/Stop controls as if it were real hosting.
 */

export type MockAction = "prepare" | "start" | "stop" | "restart";
export type MockState =
  | "pending"
  | "queued"
  | "building"
  | "starting"
  | "running"
  | "stopping"
  | "stopped"
  | "failed"
  | "expired";

export interface MockDeployment {
  id: string;
  state: MockState;
}

export interface MockResult {
  adapter: "MOCK";
  accepted: boolean;
  deployment: MockDeployment;
  message: string;
  log: string;
}

const transitions: Record<MockAction, Partial<Record<MockState, MockState>>> = {
  prepare: { pending: "queued", stopped: "queued", failed: "queued" },
  start: { queued: "starting", stopped: "starting" },
  stop: { running: "stopping", starting: "stopping" },
  restart: { running: "stopping", stopped: "starting" },
};

/**
 * Return a simulated transition for protocol/UI tests only.
 * Real adapters must authenticate to the control plane, verify ownership,
 * check expiry and resource policy, and report actual worker-confirmed status.
 */
export function simulateMockAction(
  deployment: MockDeployment,
  action: MockAction,
): MockResult {
  const nextState = transitions[action][deployment.state];

  if (!nextState) {
    return {
      adapter: "MOCK",
      accepted: false,
      deployment: { ...deployment },
      message: `Mock action '${action}' is not valid from '${deployment.state}'.`,
      log: `MOCK rejected action=${action} state=${deployment.state} deployment=${deployment.id}`,
    };
  }

  return {
    adapter: "MOCK",
    accepted: true,
    deployment: { id: deployment.id, state: nextState },
    message: `MOCK accepted '${action}'; simulated state is '${nextState}'. No process was started or stopped.`,
    log: `MOCK action=${action} from=${deployment.state} to=${nextState} deployment=${deployment.id}`,
  };
}
