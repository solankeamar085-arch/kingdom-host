# Rate-limit bucket cleanup runbook

**Status:** Operational guidance only. No scheduled cleanup job is deployed by this document.

## Purpose
The `ApiRateLimitBucket` table stores short-lived fixed-window counters. Expired rows are no longer needed for enforcing the active window, but they can accumulate over time.

## Safe bounded cleanup
Run this against the intended KINGDOM HOST PostgreSQL database using an authorized database console. Review the affected row count first, and run during a quiet period if the table is large.

Preview:
```sql
SELECT COUNT(*) AS expired_bucket_count
FROM "ApiRateLimitBucket"
WHERE "expiresAt" < NOW();
```

Delete at most 10,000 expired rows per batch:
```sql
WITH expired AS (
  SELECT ctid
  FROM "ApiRateLimitBucket"
  WHERE "expiresAt" < NOW()
  ORDER BY "expiresAt"
  LIMIT 10000
)
DELETE FROM "ApiRateLimitBucket" AS bucket
USING expired
WHERE bucket.ctid = expired.ctid;
```

Repeat only as needed until the batch returns zero rows. This intentionally avoids an unbounded one-shot delete.

## Operational safeguards
- Confirm the database/project and environment before running any deletion.
- Do not delete buckets whose expiry is in the future; they may still be enforcing a current rate-limit window.
- Do not expose a public cleanup API or accept cleanup SQL from a request.
- Use a restricted operator/database role and keep an audit record of maintenance.
- Monitor table size and query latency after cleanup.
- A future scheduled task should use a trusted server-side credential, bounded batches, observable failures, and a documented retention policy. It must not run inside a user-controlled workload.

## Limitations
This runbook does not install a schedule, prove that forwarding headers are trustworthy, or replace route-level rate-limit integration tests. Cleanup is maintenance only; it is not a complete abuse-prevention system.
