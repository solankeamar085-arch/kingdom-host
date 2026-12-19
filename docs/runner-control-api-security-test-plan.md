# Runner Control API Security Test Plan

**Status: test plan only — not executed against a live authenticated deployment.**
**Launch gate: NO-GO until these checks pass and the isolated runner is independently reviewed.**

Scope: `GET/POST /api/deployments/[id]/jobs` control-plane queue endpoints.

## Automated / integration checks required

| Case | Expected result | Status |
|---|---|---|
| GET without a session | 401 | NOT RUN |
| POST without a session | 401 | NOT RUN |
| Owner reads their deployment queue | 200, max 25 newest jobs | NOT RUN |
| User requests another user's deployment ID | 404, no job data leaked | NOT RUN |
| Missing/invalid deployment ID | 400 | NOT RUN |
| Missing or malformed idempotency key | 400 | NOT RUN |
| Body declares > 4096 bytes | 413 before JSON parse | NOT RUN |
| Chunked body exceeds 4096 bytes | 413 and stream cancelled | NOT RUN |
| Body read fails | 400 | NOT RUN |
| Invalid JSON | 400 | NOT RUN |
| Empty body, array, primitive or unknown fields | 400 | NOT RUN |
| Action outside prepare/start/stop/restart allowlist | 400 | NOT RUN |
| Valid request for owned deployment | 202; queued DB record only | NOT RUN |
| Same key + same deployment/action retry | 200; same job returned | NOT RUN |
| Same key reused for different deployment/action | 409 | NOT RUN |
| Two simultaneous requests with same key | one logical job; stable response | NOT RUN |
| DB failure during enqueue | generic safe server error; no sensitive DB detail | NOT RUN |
| Verify queue API does not execute arbitrary project code | no worker dispatch / execution | NOT RUN |

## Review notes

- Authentication and deployment ownership checks must remain server-side.
- Idempotency key uniqueness must be enforced by the database, not only application logic.
- Queue responses must not expose secrets, environment variables, internal credentials, or sensitive worker details.
- This endpoint is currently a control-plane record-only API. A queued row is **not** proof that a process started.
- Before public launch, add request-rate limits, review CSRF protections for cookie-authenticated writes, verify production error handling, and test owner/non-owner access with separate accounts.
- Do not connect untrusted user code to the web app process. A real runner needs a separately isolated execution environment, strict resource/network limits, secrets separation, audit/cleanup, and a kill switch.
