# Worker lease heartbeat renewal

`renewWorkerLease` performs one conditional PostgreSQL UPDATE using database time. It renews only a currently active lease where job ID, worker ID, fencing token, and eligible lifecycle status all match. A reclaimed job receives a new fencing token, so an old worker cannot renew its lease. The renewal duration is capped at 15–120 seconds.

The function is a server-side DB primitive, not an HTTP endpoint. Call it only after request body limits, HMAC authentication, nonce replay protection, and trusted worker scope checks. Unit tests cover input validation only; PostgreSQL concurrency, stale-worker, expiry, and route integration tests are still required. No code is executed by this module.
