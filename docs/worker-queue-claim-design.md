# KINGDOM HOST — Secure Worker Queue Claim Design

**Status: queue claim primitive + unit tests added; route remains disconnected. No worker runtime is connected and no member code is executed.**

## Current blocker

The internal claim endpoint currently accepts a caller-provided job ID, while `authorizeWorkerJobScope` intentionally denies claim requests. A valid HMAC proves worker identity; it must not grant access to arbitrary job records. Do not relax this fail-closed check just to make the endpoint return success.

## Target request

A worker sends an authenticated POST to `/internal/worker/claim` with a strict bounded JSON body containing only a requested lease duration (15–120 seconds). The worker does not submit a job ID, deployment ID, account ID, action, source URL, command, runtime limits, or secrets.

## Server-side claim algorithm

1. Authenticate the provisioned worker using the existing per-worker HMAC envelope, freshness window, and one-time nonce.
2. Check a server-controlled worker enabled/disabled registry or allowlist. A secret existing in environment configuration alone should not silently become a public enrollment mechanism.
3. Use `runtime/claim-next-runner-job.ts`: one PostgreSQL CTE statement selects an eligible queued job with database time and `FOR UPDATE SKIP LOCKED`, then atomically leases it.
4. Atomically transition the selected row to preparing, increment attempt and fencing token, assign the authenticated worker ID, and set bounded lease/heartbeat fields.
5. Return only minimal job metadata. Never return account credentials, bot tokens, environment secrets, arbitrary commands, or raw source archives in a queue claim response.
6. Return an empty-queue result when no job is eligible; do not disclose other users' queued job IDs.
7. Worker must fetch authoritative deployment policy/source details through a separately authenticated, ownership- and lease-scoped endpoint. Claim response alone is not permission to run untrusted code.

## Tests and evidence

- `runtime/claim-next-runner-job.test.ts` covers input bounds, empty queue, minimal returned metadata, and unexpected row count using mocked Prisma.
- Mock tests do not prove PostgreSQL row-locking or concurrency behavior.
- Request body rejects jobId/deploymentId/action/source/command/env/limits and unknown keys.
- Unprovisioned, disabled, invalid-signature, stale, replayed, and unauthorized worker cannot claim.
- Empty queue returns no job and leaks no identifiers.
- Two concurrent claimers cannot receive the same job; test against PostgreSQL, not only mocks.
- Only queued, available, below-max-attempt jobs can be claimed.
- DB clock sets lease; lease duration remains 15–120 seconds.
- Claim increments attempt and fencing token exactly once.
- Worker ID, lease expiry, and fencing token are required for subsequent heartbeat/ack.
- Database failure returns deny/error safely; no fallback claim.
- Worker disable/revoke immediately blocks future claims and active leases can be terminated by control plane.

## Release gate

The database claim helper and mocked unit tests exist. Next: run CI, add real PostgreSQL concurrency tests, then route validation/auth tests. Only after those gates should a worker be considered. Runtime isolation, resource limits, network policy, log redaction, stop/cleanup and abuse controls remain separate mandatory gates.
