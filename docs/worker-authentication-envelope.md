# Internal worker authentication envelope

`runtime/worker-auth-envelope.ts` defines a strict allowlisted envelope for worker service requests: worker ID, canonical UTC timestamp, random nonce, and signature. It rejects unknown/missing fields, malformed identifiers, short nonce/signature values, and timestamps outside a 60-second window.

## Critical: validation is not authentication

This code only validates the envelope's shape and timestamp. It does **not** verify a cryptographic signature, prove the worker owns the identity, or prevent nonce replay. Before any worker operation, the server must:

1. Resolve the worker ID to a provisioned identity and active credential.
2. Verify a MAC/signature over a canonical request including method, path, body hash, timestamp, nonce, and worker ID using constant-time comparison where applicable.
3. Atomically record the nonce per worker with a TTL and reject reuse.
4. Enforce authorization for the requested operation and deployment/job scope.
5. Keep credentials out of logs and user-visible responses; rotate/revoke them securely.

Do not expose an endpoint or connect this envelope validator directly to claim, heartbeat, or acknowledgement operations until cryptographic verification and replay protection are implemented and integration-tested.
