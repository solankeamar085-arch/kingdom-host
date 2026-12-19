# Account and Control API Rate Limit Verification Notes

**Status: Source/CI review only. Live integration test NOT RUN.**

## Implemented throttle
The shared database-backed limiter is used by:
- Public registration endpoint (shared registration identity + client IP)
- Email/password credentials authorization (normalized email identity)
- Authenticated deployment control POST (account ID + client IP)

Each bucket uses a hashed identifier and fixed 60-second window. The current helper allows 20 requests per bucket before blocking and returns a reset timestamp. The runner control endpoint maps blocked requests to HTTP 429 and a Retry-After header. Registration also maps blocked requests to 429. Credentials authorization returns a generic failure for blocked attempts.

## CI evidence
The GitHub Actions quality workflow passed for the commits adding:
- Persistent Postgres rate-limit bucket model
- Limiter helper
- Runner control route integration
- Registration throttling
- Credentials login throttling

These CI runs include install/build-quality checks and existing runtime unit tests. They do **not** prove live Postgres concurrency behavior or HTTP route integration behavior unless a test explicitly exercises those paths.

## Known limitations / follow-up
- Verify platform proxy behavior before trusting X-Forwarded-For. If the hosting platform does not overwrite client-supplied forwarding headers, IP-based buckets can be spoofed.
- The current helper uses fixed windows; bursts around a window boundary may allow more requests in a short period than a sliding-window algorithm.
- A shared registration identity across IPs protects per-IP bursts but does not replace bot protection or email verification.
- Credentials throttling happens inside authorize and should be monitored for database load during abuse.
- Expired bucket rows need periodic cleanup; logical expiration does not itself delete stored rows.
- Add live route tests with a dedicated test DB, verify 429/Retry-After, and test concurrent upsert increments.
- Review account enumeration behavior and login/signup abuse controls.
- This throttle is one layer, not a complete anti-abuse or security solution.

## Release stance
Keep owner preview only until integration tests, real isolated worker, lifecycle/cleanup tests, and independent security review are completed.
