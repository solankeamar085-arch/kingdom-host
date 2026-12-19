# Worker Claim Authorization — Fail-Closed Decision

The internal worker claim route currently accepts a specific job ID in its request. HMAC authentication proves the caller holds a configured worker secret, but does not prove that worker is assigned to that job.

The database schema currently has no worker assignment or queue partition policy. Therefore the scope authorization helper now **denies all claim requests** until such a policy is implemented. This is intentional: it prevents a configured worker from using a guessed or leaked job ID as permission.

## Impact
- Claim endpoint authentication can succeed, but authorization denies claim.
- Worker queue execution remains unavailable; this does not affect the website/dashboard.
- Heartbeat and acknowledgement continue to require a matching active worker lease and fencing token.

## Required before enabling claims
1. Define explicit worker provisioning and allowed queue/deployment scope.
2. Add a DB-backed assignment/claim policy; don't rely on caller-supplied job IDs.
3. Test cross-worker claim denial, unassigned deployment denial, expired assignment, and simultaneous claims.
4. Run integration tests against a disposable Neon branch.
5. Re-review route authentication, scope policy, and atomic claim together.

This change is a security guardrail, not proof of production worker authorization or runtime hosting.
