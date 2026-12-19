# Worker Claim Policy — acceptance contract

## Pure policy added

`runtime/worker-claim-policy.ts` validates that a candidate job is queued, due, not under an active lease, and below its retry ceiling. It returns the next attempt number for a caller to use as a fencing generation.

## Atomic database claim required

The policy helper is not a claim operation. A production claim must use one conditional database write (or a transaction with equivalent row locking):

- Predicate: job ID, queued status, availableAt <= database current time, attempt < maxAttempts, and lease absent/expired.
- Update: status to preparing/claimed, increment attempt, set worker identity and bounded lease expiry, update timestamp.
- Return success only when exactly one row changed.
- Use database time for expiry comparisons to avoid worker clock drift.
- Acknowledge/heartbeat only when job ID, worker identity, attempt/fencing token, and unexpired lease all match.
- Zero rows changed means stale/conflicting claim; do not execute.

Current schema has attempt and leaseUntil but does not persist worker identity/fencing-token semantics fully. Schema migration, authenticated worker API, real Postgres race tests, and infrastructure review remain required. No jobs are currently claimed or processes launched by this helper.
