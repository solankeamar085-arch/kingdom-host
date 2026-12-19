# KINGDOM HOST — Worker Recovery Operational Runbook

**Status:** documented procedure only. No scheduler is configured and no production recovery run has been performed.

## Purpose
Recover queue records whose worker lease expired, without running member code or pretending the worker is online.

## Preconditions
- Use a reviewed, authenticated internal maintenance path only; never expose the helper as a public unauthenticated endpoint.
- Verify database backup/restore readiness and inspect the affected queue before running.
- Use a disposable Neon branch for initial rehearsal.
- Confirm worker is actually unreachable or lease has expired; avoid recovery during transient latency.
- Confirm no active worker can still act on the job. Fencing token must be checked by every worker-side mutation.

## Dry review
1. Query a small sample of expired jobs and their status, attempt, lease owner, lease expiry, and fencing token.
2. Check deployment ownership and status are consistent.
3. Review jobs already at maxAttempts separately.
4. Record a before-state snapshot with secrets/source excluded.

## Bounded recovery
- Invoke `recoverExpiredWorkerJobs(batchSize)` only from a trusted server-side maintenance process.
- Begin with batch size 1–5 in a disposable branch.
- Confirm expired leases are cleared and fencing tokens increase.
- Confirm jobs below maxAttempts requeue with delay and maxAttempts jobs become failed.
- Confirm active, unexpired, queued, or terminal jobs are untouched.
- Run repeatedly with small batches; inspect result after every batch.

## After recovery
- Check worker logs and control-plane audit records.
- Ensure stale worker heartbeat/ack requests are rejected.
- Reconcile deployment state with actual host state before allowing restart.
- Escalate repeated expiry or exhausted attempts for human review; don't automatically retry forever.

## Rollback / incident response
Recovery is not a reversible runtime operation. If state is wrong, pause worker dispatch, preserve DB evidence, and use a reviewed corrective transaction. Do not decrement fencing tokens or restore old lease ownership blindly.

## Production gate
No scheduler, production endpoint, or automatic public-user recovery is authorized by this document. First pass database integration, concurrent recovery, stale-worker rejection, and operator rehearsal tests.
