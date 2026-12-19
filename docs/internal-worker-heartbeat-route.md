# Internal Worker Heartbeat Route

**Endpoint:** `POST /api/internal/worker/heartbeat`

This endpoint renews an existing worker lease; it does not start or execute project code.

## Request

JSON object with exactly these keys:
- `jobId`: existing RunnerJob identifier
- `fencingToken`: positive safe integer from the claim response
- `leaseSeconds`: integer from 15 through 120

Unknown fields are rejected. Body is capped at 4 KiB.

## Authentication and authorization

The worker must send the `x-kingdom-worker-id`, `x-kingdom-worker-timestamp`, `x-kingdom-worker-nonce`, and `x-kingdom-worker-signature` headers. HMAC covers the exact raw UTF-8 request body hash, method, route path, worker ID, timestamp, and nonce. Authentication pipeline verifies MAC, scope, and consumes nonce before renewal.

The database renewal primitive requires matching job ID, authenticated worker ID, fencing token, a still-unexpired lease, and an allowed active state. Database time is authoritative. A stale or expired lease returns 409; failed authentication returns 401.

## Limitations

This route is code-wired but requires CI, endpoint tests, and a real Neon-backed integration/concurrency test before production use. Worker secrets and trusted scope configuration must be provisioned correctly. It does not execute member code.
