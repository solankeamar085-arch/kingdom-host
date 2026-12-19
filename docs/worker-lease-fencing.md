# Worker lease and fencing validation

## Added pure validation

- `runtime/worker-lease-validation.ts` validates a strict lease envelope, identifiers, positive safe-integer fencing token, canonical UTC expiry, and non-expired lease.
- `validateFencingToken` rejects acknowledgments from an earlier lease generation.
- Tests cover valid/expired/malformed leases, unexpected fields, invalid tokens, and stale acknowledgments.

## Required database protocol before production

1. Claim a queued job in one atomic SQL statement or transaction; increment the fencing token and set worker identity + lease expiry.
2. Return the claim only after commit.
3. Every heartbeat and acknowledgment must update with predicates for job ID, worker ID, current fencing token, and an unexpired lease.
4. If the conditional update changes zero rows, reject the worker response as stale or unauthorized.
5. Reclaim expired leases through a bounded retry path and reconcile possible external process state before issuing another start.

These files are validation primitives only. They do not authenticate workers, claim jobs, persist fencing tokens, or run processes. No worker endpoint or runner is enabled.
