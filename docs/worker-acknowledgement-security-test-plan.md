# Worker Acknowledgement Route — Security Test Plan

Status: specification only. These cases have not been run against Neon or a live worker.

## Route authentication
- Missing/malformed auth envelope is rejected.
- Invalid HMAC, unknown worker secret, revoked worker, and unauthorized job scope are rejected.
- Reusing a nonce is rejected; a fresh nonce is accepted only after successful auth.
- Stale or noncanonical timestamp and oversized JSON body are rejected.
- Unknown body fields are rejected.

## Job ownership and fencing
- Worker A cannot acknowledge a lease owned by Worker B.
- A mismatched job ID or deployment scope is rejected.
- A stale fencing token cannot change state after lease reclamation.
- Expired lease cannot be acknowledged even with a correct signature.
- Expected state mismatch fails the conditional update.
- A second concurrent acknowledgement cannot apply a conflicting transition.

## Result/state consistency
- resultCode=ok cannot set failed state.
- resultCode=failed must set failed state.
- Only allowed lifecycle transitions are accepted.
- Error message is capped and never includes secrets or source contents.
- A valid current lease and transition returns a minimal status response.

## Evidence required
Run these with a disposable Neon branch and a controlled worker test harness. Capture test output, DB before/after state, and replay/concurrency results. Never use production credentials or member source code in these tests. Until completed, the endpoint is not production-ready.
