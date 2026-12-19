# Secure Runner Implementation Plan — Practical Phases

This plan describes work needed before member code can run. It is not an implementation and does not connect a worker.

## Phase 0 — Freeze and verify control plane
- Keep deployment creation as metadata/record-only.
- Confirm one-slot database constraint and owner checks.
- Keep queue actions as requests until a worker is approved.
- Review environment variable and secret handling; never log credentials.
- Establish test accounts and a written test report.

## Phase 1 — Worker contract and mock adapter
- Define a versioned queue message schema with deployment ID, action, idempotency key, attempt number, and timestamps.
- Worker must fetch trusted server-side source metadata; never accept arbitrary client-supplied command strings.
- Use explicit state transitions and reject invalid transitions.
- Mock adapter returns simulated outcomes and is labeled MOCK in all UI/logs.
- Verify retries, duplicate delivery, stale leases, cancellation, and ownership before any runtime.

## Phase 2 — Isolated internal sample runtime
- Use a dedicated worker host/service, not a Next.js request process or shared web server.
- Run only reviewed sample workloads at first, not public user repositories.
- Require per-job ephemeral sandbox, unprivileged UID, read-only base image, and restricted writable workspace.
- Enforce CPU, memory, disk, process-count, and wall-time limits.
- Default-deny network egress; allow only narrowly required endpoints after review.
- Do not mount host credentials, production database credentials, or platform secrets into workloads.
- Provide a host-level kill/disable switch, process cleanup, and audit trail.
- Test escape resistance, resource exhaustion, network restrictions, and cleanup with a security reviewer.

## Phase 3 — Restricted invite-only beta
- Require approval and clear acceptable-use policy.
- Limit accounts, runtimes, resource budgets, and deployment count.
- Add admin disable/terminate workflow, abuse reporting, and incident response.
- Monitor worker health and resource usage from trusted host telemetry.
- Verify real logs and metrics are not user-forged.
- Publish known limitations and support contact.

## Phase 4 — Public free beta
Proceed only when independent review signs off, recovery/cleanup tests pass, resource limits are enforced, and operations can respond to abuse and incidents. Keep paid plans disabled for the initial free-only launch.

## Current state
The app has deployment records, repository metadata inspection, queue request records, and owner-scoped queue/log views. No secure worker is connected. No member code is built or executed. Real process controls, logs, metrics, and 24/7 hosting are unavailable.