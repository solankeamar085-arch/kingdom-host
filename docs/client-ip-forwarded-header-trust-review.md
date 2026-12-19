# Client IP and Forwarded Header Trust Review

**Status: Required deployment review; no proxy behavior is assumed verified.**

## Risk
Rate-limit keys may combine an account/email identity with a client IP derived from request headers. Headers such as `X-Forwarded-For` are user-controllable unless a trusted edge proxy strips incoming values and writes its own canonical forwarding value. If the application blindly accepts a spoofable value, an attacker may rotate the apparent IP and weaken per-IP limits.

## Before relying on IP-based throttling
1. Identify the exact production edge (for example, Vercel's request proxy) and the framework's supported client-IP source.
2. Confirm from provider documentation or a controlled deployment test that client-supplied forwarding headers are overwritten or safely parsed.
3. Ensure the app does not trust arbitrary left-most values in a comma-separated `X-Forwarded-For` chain.
4. If trust cannot be proven, treat IP as unavailable and rely on stable account/email identifiers plus stronger abuse controls; do not claim IP throttling is effective.
5. Test malformed, missing, multi-value, and spoofed forwarding headers at the live route boundary.

## Verification record template
- Environment and deployment commit:
- Provider/proxy configuration:
- Trusted header/source:
- Provider documentation reviewed:
- Spoofed-header test result:
- Multi-hop parsing test result:
- Reviewer/date:
- Outcome: PASS / FAIL / NOT VERIFIED

## Release rule
Until this review and live route tests are complete, rate limiting is a useful defense-in-depth layer but not a verified IP-based abuse barrier. Keep public arbitrary-code hosting disabled.
