# KINGDOM HOST — Worker Heartbeat & Readiness Contract

This document defines the control-plane contract for a future isolated runner. It is documentation only: no worker is deployed, no member code is executed, and the dashboard must not show a live worker based on this contract alone.

## Worker identity and authentication
- Each worker instance receives a dedicated, rotatable credential from an operator-controlled secret store.
- Never use a member's GitHub token, session cookie, or deployment environment variables as worker authentication.
- The worker credential must be scoped to heartbeat and job-claim/report endpoints only; it must not grant member-account access.
- Requests use HTTPS and include a unique worker instance ID. Store only a hash/fingerprint of long-lived credentials where practical; redact credentials from logs.
- Add rate limits, replay-resistant request validation, expiry/rotation, and an operator revocation path before production use.

## Heartbeat payload
A heartbeat should report only operational facts:
- worker instance ID and protocol version
- timestamp and a server-verified freshness window
- readiness state: `starting`, `ready`, `draining`, or `offline`
- supported fixed runtime capabilities (not user-supplied shell commands)
- capacity counters such as reserved slots and bounded CPU/memory totals
- worker software version and last successful health check

Do not include secrets, full environment variables, source contents, or user project logs in heartbeat messages.

## Server-side validation
- Verify worker authentication and request schema before accepting any data.
- Reject unknown worker IDs, stale timestamps, unsupported protocol versions, impossible capacity values, and unknown readiness states.
- Treat heartbeat as a liveness signal only. It is not proof that a deployment is built or running.
- Mark a worker stale/offline when heartbeats exceed a configured timeout; use server time rather than trusting the worker clock.
- Keep an audit trail for worker registration, credential rotation, readiness transitions, and revocation.

## Readiness and public status
- `worker ready` means the worker passed its own health checks and can accept bounded control-plane work.
- `deployment running` must only be shown after the worker reports the deployment process started and a server-side policy validates that report.
- If there is no fresh authenticated heartbeat, show `Runner unavailable` or `Runner not connected`, never `Online`.
- Worker heartbeat and deployment process state are separate signals and should be displayed separately.

## Before enabling dispatch
1. Deploy a dedicated isolated worker environment; do not execute arbitrary member code inside Next.js or the public API service.
2. Verify disposable sandbox/container isolation, CPU/memory/disk/process/time limits, network restrictions, and cleanup.
3. Add authenticated atomic job claiming, bounded retries, leases, idempotency, and sanitized worker logs.
4. Test with a fixed harmless workload first; perform security and abuse tests before accepting member repositories.
5. Add operator pause/kill controls, monitoring, expiry cleanup, and incident response.

## Current platform status
The app currently stores deployment records and queue history. The authenticated heartbeat endpoint, worker deployment, sandbox, job dispatcher, and real start/stop lifecycle are not implemented. Do not advertise actual hosting or 24/7 uptime until these are deployed and verified.
