# Runner Control API Security Review (Static)

Date: 2026-12-19

## Scope reviewed
- `app/api/deployments/[id]/jobs/route.ts`
- `auth.ts`

This is a source inspection only. It is not a penetration test, integration test, or launch approval.

## Positive controls observed
- Both GET and POST require an authenticated session.
- Deployment lookup is scoped to the current session user, preventing a normal cross-owner ID lookup.
- Deployment IDs are length-checked.
- POST requires a constrained idempotency key.
- Request body is capped at 4 KiB using both Content-Length and streamed byte counting.
- JSON is parsed with an error response; payload must be a plain object with exactly one allowlisted action.
- Idempotency collisions are checked for deployment/action mismatch; concurrent same-request retry is handled.
- The endpoint records a job only and explicitly reports that execution is not connected.

## Items still requiring verification or implementation
1. **CSRF / origin validation:** No explicit Origin or Referer validation is visible in this route. Verify the Auth.js cookie SameSite behavior and add defense-in-depth origin checks for browser POSTs if appropriate.
2. **Rate limiting:** No route-level per-user/IP throttling is visible here. Add a durable rate limit before public beta; do not rely on in-memory counters on serverless instances.
3. **Credentials sign-in throttling:** The Credentials authorize callback performs user lookup and bcrypt comparison but no explicit throttle is visible in this file. Review the sign-in flow for brute-force protection and generic error behavior.
4. **Session and owner integration tests:** Exercise unauthenticated, owner, and non-owner calls against a test database and real route handlers.
5. **Body edge cases:** Test missing body, invalid JSON, oversized declared length, oversized streamed body, read failure, wrong content type, and unknown action fields.
6. **Idempotency and concurrency:** Test same key/same action, same key/different action, and concurrent duplicate requests under database constraints.
7. **Abuse / operational controls:** Add audit events, queue limits, retention/cleanup, and an admin kill switch before any runner is connected.

## Current launch decision
**NO-GO for public code execution.** The route is queue-recording only. No secure worker, sandbox, resource enforcement, live process execution, or end-to-end runner security has been proven by this review.
