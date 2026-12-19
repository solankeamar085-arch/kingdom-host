# KINGDOM HOST — Secure Runner Blueprint (Design Only)

**Status: Not implemented. This document is a design gate, not a working execution service.**

Never run member-controlled source code inside the Next.js web process, Vercel Functions, the Render web service, or an operator's personal device. A future runner must be a separate, disposable worker environment with isolation enforced outside the submitted program.

## Proposed control-plane / execution-plane split

- **Web control plane:** authentication, account dashboard, project metadata, action requests, operator controls.
- **Queue/database:** durable action records, unique idempotency keys, leases, attempts, deadlines, audit metadata.
- **Worker coordinator:** claims only eligible queue records; verifies owner/project state; applies policy and resource caps; records state transitions.
- **Disposable execution sandbox:** builds and runs one project at a time, with no access to control-plane credentials or host filesystem.
- **Logs and metrics:** bounded output collection; redact secrets; label worker-reported values as untrusted until validated.

## Minimum isolation gate before any public code execution

1. Separate host and tenant boundary; no privileged container, host socket, or host filesystem mounts.
2. Dedicated unprivileged identity, read-only base image, minimal capabilities, and a tested syscall/security profile.
3. Hard CPU, memory, disk, process-count, output-size, and wall-clock limits enforced by the host/orchestrator.
4. Default-deny network policy; controlled egress and protections against internal metadata/private-network access.
5. Build and runtime credentials never included in source, image layers, process listings, or logs.
6. Per-project ephemeral workspace; immutable source revision; cleanup after stop, crash, expiry, and timeout.
7. Explicit health checks, worker heartbeat, job lease expiration, bounded retries, and duplicate-action safety.
8. Operator kill switch that terminates the sandbox and prevents new claims.
9. Abuse reporting, rate limits, acceptable-use enforcement, and audit trail.
10. Independent security review and adversarial tests in a disposable staging environment.

## Queue state model

Suggested states: queued → leased → running → succeeded / failed / canceled / timed_out.

- A lease has a deadline and worker identity; expired leases can be recovered.
- Each action uses an idempotency key scoped to the project.
- Retry only transient infrastructure errors; never retry untrusted source indefinitely.
- User-facing status must distinguish “request queued” from “worker accepted”, “process running”, and “process healthy”.
- Start/Stop/Restart must not report success until the worker confirms the actual process transition.

## Staged implementation

### Stage 0 — Current app
Store project records and action requests only. No source download, build, or execution.

### Stage 1 — Private mock worker
Use synthetic test jobs and fake process states. Validate queue claiming, leases, retries, logs, and operator controls without executing user source.

### Stage 2 — Isolated internal test runner
Only operator-owned harmless sample projects in a disposable sandbox; verify quotas, network policy, cleanup, and kill switch.

### Stage 3 — Restricted invite-only pilot
Enable only after all isolation gates pass, with low quotas, manual review, abuse handling, and honest availability labels.

### Stage 4 — Public beta
Expand cautiously based on monitoring, security results, capacity, and incident response readiness.

## Current limitation
KINGDOM HOST currently has a web dashboard and database-backed records/queue. This blueprint does not provision compute, create containers, or run member bots. Free Vercel/Render web hosting is not a substitute for a persistent, isolated bot worker.
