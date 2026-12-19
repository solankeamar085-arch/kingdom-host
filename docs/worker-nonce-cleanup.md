# Worker nonce expiry cleanup

`runtime/cleanup-expired-worker-nonces.ts` removes expired nonce records in small batches using PostgreSQL's clock, ordered expiry, and `FOR UPDATE SKIP LOCKED`. The batch size is validated and hard-capped at 500. The helper returns the deleted row count and can be safely called repeatedly by a future trusted maintenance worker.

Do not run cleanup from an unauthenticated public request. Schedule it only after a trusted maintenance mechanism exists; this helper does not create a scheduler or worker endpoint. Nonce consumption must remain after envelope validation, HMAC verification, and worker/job authorization.
