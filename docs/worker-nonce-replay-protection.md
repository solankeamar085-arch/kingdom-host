# Worker nonce replay protection

Worker request nonces are persisted with a SHA-256 key derived from worker ID and nonce. The primary-key uniqueness constraint is the atomic replay guard: concurrent requests using the same worker+nonce cannot both create the row. The raw nonce is not stored.

## Required call order
1. Validate canonical envelope and timestamp freshness.
2. Load active provisioned worker secret and verify HMAC.
3. Authorize the worker for the exact job/deployment/action.
4. Consume nonce using `consumeWorkerNonce`.
5. Only after successful consumption, perform the state-changing operation.

Do not consume nonce before signature verification (otherwise unauthenticated traffic can fill the table). A nonce must be unique per worker and request. Keep expiry cleanup bounded and scheduled; expired rows still block reuse until deleted, which is safe. Add PostgreSQL integration tests for simultaneous duplicate inserts and cleanup before enabling any endpoint.

This is a persistence primitive, not a complete endpoint. Worker secret provisioning, authorization, endpoint wiring, integration tests, and runtime remain separate release gates.
