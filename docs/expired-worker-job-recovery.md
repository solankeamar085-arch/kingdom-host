# Expired Worker Lease Recovery

The `recoverExpiredWorkerJobs(batchSize)` helper recovers a bounded batch (1–100) of RunnerJob records whose worker lease expired while in an active state.

- Uses PostgreSQL time and `FOR UPDATE SKIP LOCKED` to coordinate concurrent recovery workers.
- Clears expired lease ownership.
- Increments fencing token to invalidate stale worker heartbeat/ack attempts.
- Requeues below max attempts with a bounded delay (15 seconds per attempt, capped at 5 minutes).
- Marks jobs failed when attempt count reaches configured max.
- Returns only metadata; never downloads or executes member code.

This is a DB helper only, not a scheduled task or HTTP route. It requires Neon integration/concurrency tests and an operational scheduler before production. Do not run it against production until reviewed and tested.
