# KINGDOM HOST — Mock Runner Protocol Test Plan

> Design and test checklist only. This does not execute member code or connect a production worker.

## Goal
Validate the control-plane queue contract with a local/mock worker before any real sandbox exists. Keep public beta record-only until isolation gates in `secure-runner-blueprint.md` pass.

## Test fixture
- Create one test member and one deployment record owned by that member.
- Create a second member and deployment to verify tenant boundaries.
- Use a fake worker that reads queue messages and returns deterministic acknowledgements; it must never launch a shell, container, or repository code.
- Use test-only database records and fake timestamps; do not use production member projects.

## Queue contract cases
1. **Allowed actions:** `prepare`, `start`, `stop`, `restart` are accepted for an owned deployment and return queued status only.
2. **Reject unknown action:** arbitrary strings and missing action return 400; no job record is created.
3. **Authentication:** unauthenticated request returns 401 and creates no job.
4. **Ownership:** another member's deployment returns 404/403 and creates no job.
5. **Idempotency:** same deployment + idempotency key returns the existing job, not a duplicate.
6. **Key validation:** absent, too short, or too long key is rejected before database write.
7. **Enqueue semantics:** response is 202 and explicitly says worker execution has not happened.
8. **Retry safety:** fake worker simulates transient failure; attempt counter increments, job remains bounded by retry policy, and no duplicate project is created.
9. **Lease handling:** fake worker claims a job, heartbeat extends lease, and an expired lease can be reclaimed once without concurrent ownership.
10. **State transitions:** only valid transitions are accepted; terminal success/failure cannot silently revert to queued.
11. **Logs:** mock output is attached to the correct deployment; member A cannot read member B logs; output is capped and secrets are redacted.
12. **Cleanup:** fake worker marks temporary workspace cleanup complete; test verifies no persistent source copy or credentials remain.
13. **Kill switch:** disabled-worker mode rejects new execution claims while preserving queued records for inspection.
14. **Audit:** enqueue, claim, retry, completion, and cancellation produce actor/time/action audit events.

## Acceptance gate
- All tests pass in isolated test environment.
- No test launches arbitrary code or uses real user repositories.
- Cross-member access tests pass for deployment, queue, and logs.
- Retry, lease, timeout, output-size, and cleanup behavior are documented.
- Security review approves sandboxing, resource caps, network policy, secret handling, and kill switch before any invite pilot.

## Current state
The app currently stores deployment and runner-job records and exposes owner-protected queue/log views. No worker is connected, so these tests are a plan—not a claim of tested or live execution.