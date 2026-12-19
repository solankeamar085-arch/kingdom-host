# Internal worker claim route

`POST /api/internal/worker/claim` accepts a bounded JSON body containing only jobId and leaseSeconds. Authentication envelope fields are supplied in `x-kingdom-worker-id`, `x-kingdom-worker-timestamp`, `x-kingdom-worker-nonce`, and `x-kingdom-worker-signature`. HMAC binds worker identity, method, fixed route path, SHA-256 of the exact transmitted UTF-8 body, timestamp, and nonce.

The route parses the body with a 4 KiB stream cap, authorizes the job scope, consumes the nonce after successful MAC/scope checks, then performs a conditional atomic DB claim. No source code, shell command, or environment variables are accepted. This route is a control-plane claim only; it does not build or run member projects.

Before enabling this route in production, verify reverse-proxy path/method handling, exact body signing in the worker client, DB migration state, environment secrets, rate limits, audit logging, and integration tests against a real PostgreSQL database. Keep worker secrets out of client-visible responses and logs.
