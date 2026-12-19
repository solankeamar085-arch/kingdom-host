# Runner Worker Architecture Decision Record (ADR)

**Decision: Keep the execution worker separate; do not implement a public arbitrary-code worker inside the web app.**  
Status: Architecture decision only. No worker is deployed or connected.

## Why
KINGDOM HOST accepts member-controlled source repositories. Build/install scripts and runtime code are untrusted. Executing them in the Next.js API process, a shared web service, or a privileged container risks exposing application credentials, the database, other users' data, and the host.

## Control plane
- Next.js web app handles sign-in, account/deployment records, ownership checks, request validation, and queue metadata.
- PostgreSQL stores deployment/job state and idempotency records.
- API sends only a small versioned metadata message: deployment ID, allowlisted action, idempotency key, attempt, timestamp.
- Worker authenticates with a narrowly scoped service identity; never accepts client-supplied shell command, environment, or secret payload.
- Queue state remains clearly marked as queued until an authenticated worker claims and reports it.

## Worker plane (future; requires security review)
- Dedicated host or isolated worker service, not the web application runtime.
- Disposable per-deployment sandbox with unprivileged user and read-only base filesystem.
- Hard CPU, memory, disk, process-count, and wall-time quotas enforced by host-level controls.
- Default-deny network egress and block private networks/cloud metadata endpoints.
- No Docker socket, host filesystem, platform environment secrets, or production DB credentials mounted into workload.
- Source pinned to a specific commit; dependency/build artifacts treated as untrusted.
- Sanitized logs, bounded output, strict cleanup, and operator kill switch.
- Worker states authenticated and validated before the dashboard reports a workload running.

## Initial test sequence
1. Run reviewed hello-world/sample workloads only in a private internal test.
2. Verify isolation boundaries, quotas, blocked network destinations, secret non-exposure, process termination, disk cleanup, and log redaction.
3. Perform failure/retry/lease/concurrency tests against a dedicated test database.
4. Have a qualified security reviewer assess sandbox configuration and escape/resource-exhaustion risk.
5. Only then consider a tiny invite-only beta with manual approval and a rapid shutdown path.

## Out of scope until approval
- Public source archive uploads or arbitrary command configuration.
- Unlimited or claimed 24/7 bot runtime.
- Shared privileged Docker daemon or direct execution on Vercel/Render web service.
- Real CPU/RAM/uptime metrics without trusted worker telemetry.

## Current project state
The repository contains a database-backed deployment/job control plane, request validation, owner checks, rate limiting, and a mock/protocol test foundation. No secure worker is connected and no user code is executed. Release remains owner-preview only / NO-GO for public hosting.
