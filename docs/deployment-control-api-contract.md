# KINGDOM HOST — Deployment Control API Contract

**Current implementation:** browser-authenticated control requests are validated and stored as queue/job records. No connected worker consumes these jobs, and no project process is launched. This contract is the next integration boundary; it does not itself provide runtime hosting.

## Browser request

- Must be authenticated with a valid application session.
- Must pass the same-origin defense-in-depth check.
- Must pass the persistent per-account control rate limit.
- Actual streamed JSON body is limited to 4 KiB.
- JSON must be an object with exactly one field, `action`.
- `action` must be one of `prepare`, `start`, `stop`, or `restart`.
- Deployment ID is obtained from the server-side route/resource context, never trusted from an arbitrary client payload.
- Server verifies deployment ownership and current status before creating a job.

## Server-created job

The server generates the job identifier and idempotency key. It records the requested action, deployment reference, creation time, and a state version. The job contains no source code, shell command, archive, arbitrary runtime options, or secrets.

## Worker acknowledgment

A future worker must authenticate independently and return only a bounded, schema-validated acknowledgment referencing the same job ID and state version. The control plane must reject mismatched IDs, stale versions, unknown statuses, oversized responses, and unauthenticated acknowledgments.

## State transition rules

- `pending` may move to `preparing` or a documented terminal failure.
- `preparing` may move to `ready` or a documented terminal failure.
- `ready` may move to `starting`.
- `starting` may move to `running` or a documented terminal failure.
- `running` may move to `stopping`.
- `stopping` may move to `stopped` or a documented terminal failure.
- `stopped` may move to `starting`.
- Repeated action delivery must be idempotent; it must not create duplicate processes.
- Expired deployments are not startable; stop/cleanup remain available.

These are proposed acceptance rules. They must be reconciled with the actual Prisma enum/schema and enforced atomically before the worker is connected.

## Mandatory verification

Before enabling runtime controls, test ownership isolation, duplicate job delivery, state races, rate-limit behavior, expired deployments, worker authentication/revocation, crash recovery, cleanup, log redaction, and resource/network isolation. A passing metadata unit test is not proof of these runtime guarantees.
