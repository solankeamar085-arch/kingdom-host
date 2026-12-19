# Worker HMAC authentication primitive

`runtime/worker-hmac-auth.ts` adds HMAC-SHA256 signing and verification for a canonical request tuple: worker ID, HTTP method, path, SHA-256 body digest, timestamp, and nonce. Verification uses Node's `timingSafeEqual` and rejects malformed MACs/body hashes and secrets shorter than 32 characters.

## Security boundary

This is a cryptographic primitive, not a complete worker authentication service. It does not provision or retrieve worker credentials, validate the timestamp envelope, atomically prevent nonce replay, authorize job/deployment scope, or provide a route. The caller must perform those checks before any state-changing operation. Never log the secret or MAC input containing sensitive request data.

Unit tests cover valid signatures and tampering with every canonical field, wrong secrets, malformed MACs, and short secrets. No worker endpoint is exposed and no runtime execution is enabled.
