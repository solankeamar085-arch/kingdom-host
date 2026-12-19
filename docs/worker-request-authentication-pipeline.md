# Worker request authentication composition

The server-only `authenticateWorkerRequest` composes envelope validation, provisioned-secret lookup, HMAC verification, worker scope authorization, and persistent one-time nonce consumption in that order.

Required route integration:
1. Read a strictly bounded raw request body and hash the exact bytes used for signature verification.
2. Validate the allowlisted envelope and timestamp freshness.
3. Load the worker secret from a trusted secret store; never from request JSON or repository files.
4. Verify HMAC-SHA256 over worker ID, method, canonical route path, body hash, timestamp, and nonce.
5. Authorize the worker against the specific job/deployment and permitted action.
6. Atomically consume the nonce in PostgreSQL.
7. Only then execute the worker operation.

This is an authentication gate, not a route or complete worker service. Secret loading and scope authorization are injected and must be securely implemented. Do not connect it to a public action endpoint until secret provisioning/rotation, exact body-byte handling, database migration, and integration tests are complete.
