# KINGDOM HOST — Atomic Database State Transition Plan

## Status
Design and review artifact only. This is **not** implemented in route handlers and does not prove database concurrency safety. Do not enable real worker execution based on this document alone.

## Required invariant
A state change must be accepted only when the row still has the state/version the caller read, the proposed transition is in the allowlist, and the actor is authorized for that deployment/job. A stale worker or browser request must affect zero rows.

## Compare-and-set (CAS) pattern
For a single-row transition, use a conditional update inside a transaction:
- identify the exact deployment/job ID
- include expected current state (and version/fencing token if available) in the WHERE clause
- update to the proposed state and increment the version
- require exactly one affected row; zero means stale/conflicting request
- write a bounded audit/log record in the same transaction
- never accept a state supplied by a browser as authoritative

Illustrative SQL shape (adapt names/types to the final schema; do not paste into production without migration/review):

```sql
UPDATE "RunnerJob"
SET status = $next, "updatedAt" = NOW()
WHERE id = $job_id
  AND status = $expected_current;
```

The application must validate the transition allowlist before this query and check the affected-row count after it. For worker-originated updates, also verify authenticated worker identity, current lease owner, lease expiry, and fencing token in the WHERE clause.

## Transaction boundaries
1. Authenticate the user or worker.
2. Resolve deployment ownership / worker lease from trusted database state.
3. Validate the requested action and allowed transition.
4. CAS-update the state/job row.
5. Insert audit event and enqueue follow-up work transactionally (use an outbox if dispatch is external).
6. Commit.
7. Dispatch only after commit; worker must independently revalidate authorization and lease.

## Concurrency acceptance tests
- Two simultaneous requests using the same expected state: exactly one succeeds.
- Old worker with expired lease: update affects zero rows.
- Worker with stale fencing token: update affects zero rows.
- User A attempts User B deployment: no state change and no job created.
- Browser sends arbitrary status: rejected; browser may request actions only.
- Audit insert failure: transaction rolls back state update.
- Retry with same idempotency key: returns existing job, does not duplicate execution.
- Cancel/stop racing with start: final state follows documented transition policy; no orphan process.
- Database timeout/serialization failure: bounded retry only for known retryable errors; no blind repeated process launch.

## Release gate
Before production use, implement the CAS logic in a reviewed server-only module, integrate all control routes, add real Postgres concurrency tests (not just mocked Prisma), run migrations safely, and verify worker lease/fencing enforcement. Keep runtime disabled until those checks and the separate-host isolation tests pass.
