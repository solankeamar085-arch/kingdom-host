# Worker secret provisioning and rotation baseline

The server-side secret loader reads only a worker-specific environment variable named `KINGDOM_WORKER_SECRET_<WORKER_ID>`, where the worker ID must use uppercase letters, digits, and underscores. Request bodies, database rows, GitHub files, and client-visible configuration must never carry the raw secret.

For initial owner-managed testing:
- Generate a 32-byte cryptographically random URL-safe secret using the server-only helper.
- Store it as a secret environment variable in the control plane and provision the same value into the trusted worker's secret store using a secure out-of-band process.
- Never print, commit, email, or expose the secret in dashboard/API responses.
- Rotate by provisionally installing a new secret on both sides, switching the control plane to the new value, verifying worker connectivity, then revoking the old value. Support key IDs/overlap windows before multi-worker scale.
- Log only a short SHA-256 fingerprint for inventory; never log the secret.

This is a baseline loader and generation primitive, not a self-service provisioning UI or a complete rotation protocol. Vercel/Render environment updates and actual worker secret delivery are manual and not performed by this code. Prefer a dedicated secret manager before production scale.
