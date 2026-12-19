# Atomic worker lease claim implementation

## Changes

- Prisma RunnerJob now has nullable `leaseWorkerId`, `fencingToken` (default 0), and a lease-expiry index.
- Additive SQL migration: `prisma/migrations/20261219090000_worker_lease_fencing/migration.sql`.
- Server-only helper `runtime/atomic-worker-claim.ts` uses one conditional PostgreSQL UPDATE with RETURNING. It claims only a queued, due, retry-eligible job whose lease is absent or expired; increments attempt and fencing token; stores worker ID and lease expiry using database time.
- Lease length is restricted to 15–120 seconds.

## Critical security condition

This helper is not an API and must only be invoked after a worker identity has been authenticated and authorized. It does not itself authenticate the caller. Do not expose it through a public route until a signed/rotatable service credential or workload identity, per-worker authorization, request size limits, replay prevention, and kill switch are implemented and tested.

## Validation still needed

- Prisma schema validation and generated client build.
- Apply migration in a disposable/test database, verify existing rows receive fencingToken=0.
- PostgreSQL concurrent claim test: two worker sessions request the same job; exactly one receives a row.
- Test stale worker acknowledgments against persisted worker ID, fencing token, and unexpired lease.
- Verify retry limit, future availableAt, expired lease reclaim, and worker crash recovery.

No worker endpoint, live bot process, or user-code execution is enabled by this commit.
