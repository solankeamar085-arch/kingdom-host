# Account and Runner API Integration Security Test Plan

**Status: Test plan only — execution NOT RUN.**  
This document defines safe checks for the deployed web/control plane. It does not claim penetration testing, runtime isolation, or public code execution is verified.

## Preconditions
- Use a dedicated test account and a non-production test deployment where possible.
- Confirm the deployment is the intended commit and the database schema is migrated.
- Never use real user passwords, OAuth tokens, or production secrets in test logs.
- Rate-limit tests should be short and coordinated; avoid load testing the public site.

## Registration
- [ ] Valid name/email/password creates one account and returns 201.
- [ ] Invalid email, short/long name, short/long password, wrong JSON shape, malformed JSON, and oversized body are rejected.
- [ ] Duplicate email is rejected without creating a second user.
- [ ] Repeated signup requests from the same client identity eventually return 429 and a Retry-After header.
- [ ] Password is stored as a hash; API response does not include passwordHash or other credential fields.

## Email/password login
- [ ] Correct credentials create a valid session and reach dashboard.
- [ ] Incorrect credentials do not reveal whether an email exists.
- [ ] OAuth-only account without passwordHash cannot authenticate through Credentials.
- [ ] Repeated failed attempts hit the persistent throttle; blocked requests fail closed.
- [ ] Session/JWT contains user ID only as needed; no password or secret claims.

## Runner control API
- [ ] Unauthenticated POST returns 401.
- [ ] Cross-origin POST is rejected.
- [ ] Authenticated user can only query/control their own deployment; another user's ID returns 404.
- [ ] Invalid/missing idempotency key, unknown action/fields, malformed JSON, and oversized body are rejected.
- [ ] Same idempotency key + same deployment/action returns the existing job.
- [ ] Same key with different deployment/action returns 409.
- [ ] Concurrent retry does not create duplicate jobs.
- [ ] Rate limit returns 429 and Retry-After after threshold.
- [ ] Accepted request only stores a queued record; response clearly states execution is not connected.
- [ ] No route starts arbitrary user code or exposes environment secrets.

## Account and slot invariants
- [ ] One account can create at most one deployment record; DB unique constraint is enforced under concurrent attempts.
- [ ] User A cannot read, update, delete, or enqueue jobs for User B's deployment.
- [ ] Deleting an account cascades only its own records according to policy.
- [ ] Dashboard status and slot count are based on database records, not hardcoded demo values.

## Results record
For each test, record date, tested commit/deployment URL, expected result, observed result, and pass/fail. Redact emails, IPs, request cookies, authorization headers, and all secrets.

## Launch limitation
Passing these checks is not sufficient for a hosting launch. A real isolated worker, resource/network restrictions, lifecycle/cleanup tests, abuse controls, independent security review, and end-to-end execution tests are still required before enabling public arbitrary-code execution.
