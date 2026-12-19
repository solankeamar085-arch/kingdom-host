# KINGDOM HOST — Worker Service Authentication Design

**Status: design only. No worker endpoint or credential is implemented by this document.**

The queue currently stores metadata jobs only. Before a separate worker may poll or acknowledge them, establish a dedicated service identity and authorization boundary.

## Preferred transport

- Use HTTPS with a private service endpoint.
- Prefer platform-supported workload identity or short-lived credentials where available.
- If static credentials are unavoidable for an early prototype, use a random high-entropy secret stored only in the control plane's secret manager and worker environment. Never commit it, put it in a browser bundle, or return it from an API.
- Rotate/revoke credentials and maintain a documented emergency disable procedure.
- Do not use a shared admin database password as worker authentication.

## Authorization scope

The worker identity may only:
1. Claim eligible queued jobs using a bounded lease.
2. Read the minimum deployment metadata for a claimed job.
3. Acknowledge state changes for that job and lease.
4. Submit bounded, redacted runtime log records.

It must not read user password hashes, OAuth tokens, session rows, unrelated deployments, or arbitrary database tables. Do not give the worker database-owner/admin credentials. Prefer a narrow API over direct database access; if direct access is temporarily chosen, create a dedicated least-privilege database role and review its grants before use.

## Request integrity and replay resistance

Every worker request must be authenticated independently of JSON schema validation. For a signed request design, include:
- HTTP method and canonical path
- timestamp with a short acceptance window
- cryptographically random nonce
- exact body digest
- key identifier for rotation

The server verifies signature, timestamp, nonce uniqueness, body digest, key status, and authorization scope before processing. Reject reused nonces, mismatched digests, unknown key IDs, expired credentials, and oversized bodies. TLS remains mandatory; signatures do not replace transport security.

## Job lease and fencing

- Claim jobs atomically; never select then update in separate unprotected steps.
- A lease has a bounded expiry and worker identity.
- Every claim increments a monotonically increasing attempt/fencing token.
- Acknowledgments must match the current lease and fencing token; late responses from a previous worker attempt are rejected.
- Lease expiry permits retry only after checking whether an external process may already exist.
- Idempotency keys prevent duplicate logical requests; they do not alone prevent duplicate OS processes.
- State changes use compare-and-set/transactional checks and a defined transition table.

## Safe failure behavior

- Fail closed if identity, authorization, lease, deployment expiry, or state cannot be verified.
- Never interpret an acknowledgment as permission to execute arbitrary commands or source payloads.
- Bound response size, log length, retry count, and execution time.
- Redact credentials and environment values from errors and logs.
- Add a control-plane kill switch that blocks new claims and start actions, while allowing audited stop/cleanup operations.

## Acceptance evidence required

Before enabling this integration, add automated tests for signature tampering, wrong method/path, body digest mismatch, expired/future timestamps, replayed nonce, revoked key, cross-deployment access, stale fencing token, duplicate claim, worker crash/recovery, oversized responses, log secret redaction, and kill-switch behavior. Perform a separate security review of the actual deployment and infrastructure configuration.
