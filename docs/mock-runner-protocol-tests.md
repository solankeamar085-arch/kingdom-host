# Stage 2: Mock Runner Protocol Tests

This stage tests queue lifecycle behavior using harmless mock jobs only. It must never download, install, build, or execute member repositories.

## Scope

- Use only jobs created for a trusted test deployment.
- Mock worker claims a queued job, records a short lease and heartbeat, then completes a deterministic simulated action.
- Keep runner availability false in production until a real isolated worker is deployed and validated.
- Do not change member deployment status to running/stopped based on mock results.

## Required scenarios

1. Claim one queued job and ensure a second worker cannot claim the same job while its lease is active.
2. Expire a lease and verify the job can be reclaimed within the configured attempt limit.
3. Reject unknown action values and malformed idempotency keys at the API boundary.
4. Repeat the same idempotency key and confirm exactly one job record exists.
5. Reuse a key for a different deployment or action and return a conflict without exposing another user's job details.
6. Verify an unauthenticated request returns 401 and a member cannot read or enqueue jobs for another member's deployment.
7. Simulate success/failure and ensure only sanitized error text is persisted.
8. Confirm the mock worker has no source checkout, shell execution, Docker socket, or production runtime credentials.

## Exit criteria

- Automated tests cover ownership, idempotency, action allowlist, lease handling, retries, and sanitized errors.
- Test fixtures and mock worker are clearly marked non-production.
- Dashboard continues to say **Runner not connected** and does not present mock state as live hosting.
- No member source code is executed.

## Next real-runner gate

Only after mock tests pass should a trusted sample app be used to prove sandbox isolation, resource limits, network restrictions, cleanup, and operator kill switch. Member code stays disabled until that proof is complete.
