# Worker heartbeat and lease renewal

`runtime/renew-worker-lease.ts` provides a server-only, single-statement PostgreSQL lease renewal. It updates the heartbeat and lease expiry only if:

- the job ID matches;
- the previously authenticated worker ID owns the lease;
- the fencing token matches the current lease generation;
- the current lease is still unexpired according to PostgreSQL `NOW()`;
- the job is in an active lifecycle state;
- the requested lease extension is 15–120 seconds.

An expired lease cannot be revived by its former owner. The worker must re-enter the authenticated claim flow and receive a fresh fencing token.

## Important limitations

This is a database primitive, not a worker endpoint or authentication implementation. Callers must authenticate the worker before invoking it. Integration tests must exercise concurrent renewals, expiration, and replacement claims against PostgreSQL. Every worker side effect must independently enforce the fencing token. The production worker, process supervisor, isolation, quotas, and real bot execution are still absent.
