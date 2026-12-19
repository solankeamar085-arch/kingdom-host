# KINGDOM HOST — Secure Worker Queue Claim Design

**Status: queue claim helper, worker registry authorization, and route integration committed. CI is pending. No worker runtime is connected and no member code is executed.**

## Claim endpoint

POST `/internal/worker/claim` accepts only a strict JSON body containing `leaseSeconds` (15–120). The caller cannot select a job ID, deployment, action, source, command, environment, or resource limits.

## Authorization and queue flow

1. Validate bounded body; preserve exact bytes for HMAC verification.
2. Authenticate the worker with the existing HMAC envelope, timestamp freshness, and single-use DB nonce.
3. Require a persisted `WorkerRegistry` row with both `enabled=true` and `canClaimJobs=true`. Environment secret presence alone is not enrollment.
4. Claim one eligible queued job with PostgreSQL CTE + `FOR UPDATE SKIP LOCKED`, atomically updating attempt, fencing token, worker lease, expiry and heartbeat.
5. Return minimal metadata only. No source code, commands, account credentials, bot tokens, or environment secrets.
6. No eligible job returns 409 without disclosing other queued job identifiers.

## Operator provisioning

The `WorkerRegistry` table is an explicit enrollment/permission gate. Worker secrets remain server environment variables named `KINGDOM_WORKER_SECRET_<WORKER_ID>`. Before any worker is enabled, an operator must provision its ID, secret, and registry row through a controlled admin procedure. No public registration endpoint exists. Registry migration is committed but **not applied to Neon**.

## Tests and evidence

- Claim request validator rejects jobId/deploymentId/action/source/command/env/limits and unknown keys.
- Queue claim unit tests use mocked Prisma; they do not prove PostgreSQL concurrency.
- Registry authorization tests cover disabled, unprivileged, missing, invalid-scope and DB-error deny cases.
- Route HMAC/replay/registry/claim integration still needs dedicated route tests.
- A real PostgreSQL concurrency test must prove two workers cannot receive the same job.
- Worker disable/revoke, lease expiry and fencing must be validated in a real DB.

## Release gate

This endpoint now connects the authentication flow to queue-wide atomic claiming, gated by persisted enrollment. It is still not a safe hosting runner: no source fetching/building/execution, sandbox isolation, CPU/RAM/disk/process limits, network restrictions, live logs, metrics, stop/cleanup enforcement or adversarial runtime tests exist. **Hosting launch remains NO-GO.**
