# Internal Worker Acknowledgement Route

Endpoint: `POST /api/internal/worker/ack`

Accepts only job ID, fencing token, expected/next lifecycle state, result code, and optional bounded error message. Unknown fields and bodies above 4 KiB are rejected. It never accepts source code, shell commands, environment variables, or arbitrary payloads.

Worker must sign the exact raw UTF-8 body hash, method, route, worker ID, timestamp and nonce. Authentication, trusted scope check and nonce consumption occur before the DB helper. The atomic DB update checks worker, job, fencing token, unexpired lease and expected status; stale workers cannot acknowledge reclaimed jobs.

This route needs CI, route-level tests and Neon-backed integration/concurrency tests before production use. It updates job metadata only and does not execute member code.
