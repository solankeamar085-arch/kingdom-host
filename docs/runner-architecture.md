# KINGDOM HOST — Isolated Runner Architecture

## Current state
The web app stores a deployment record and console log entries. It does not download, build, or execute member code. Do not show a deployment as running unless a runner reports a verified process state.

## Required architecture before running user code
1. **Web control plane (Next.js):** authenticate members, enforce one deployment slot per user, validate source metadata, create lifecycle requests, and display worker-reported status.
2. **Queue:** persist an immutable job ID, deployment ID, requested action, timestamp, and state. Use retry limits and idempotency so duplicate requests do not start duplicate processes.
3. **Isolated worker:** execute each member project in a disposable sandbox/container with no host privileges, no Docker socket, no access to the web app's secrets or database credentials, and strict CPU, memory, disk, process, and wall-clock limits.
4. **Source handling:** accept only supported public Git repositories initially; pin the exact commit SHA. Fetch source in a separate restricted step. Do not trust repository scripts, package install hooks, filenames, or user-provided start commands.
5. **Secrets:** member environment variables must be encrypted at rest, masked in UI/logs, and delivered only to that deployment's runtime. Never pass control-plane credentials to the worker.
6. **Network policy:** restrict outbound traffic and block cloud metadata/private infrastructure addresses to reduce SSRF and abuse. Define allowed ports and ingress separately.
7. **Logs and lifecycle:** worker sends structured start/build/exit/error events to an authenticated API. Apply log size limits, retention, redaction, and rate limits. Start/Stop/Restart must reflect actual worker acknowledgements.
8. **Cleanup and abuse controls:** automatic expiry, quota enforcement, deployment deletion cleanup, per-account rate limits, audit records, and a manual kill switch.

## Safe rollout phases
- Phase A: keep the current record-only flow and make status labels explicit.
- Phase B: add queue/job records and authenticated worker heartbeat; no user code yet.
- Phase C: deploy a sandbox proof-of-concept using a harmless fixed test workload; verify isolation, resource limits, cleanup, and logs.
- Phase D: allow a small allowlist of runtimes and source formats only after security tests and operational monitoring.
- Phase E: public launch only after capacity, abuse response, data deletion, and costs are understood.

## Free-tier reality
A free web service that sleeps on inactivity is not suitable for reliable always-on bots. Free quotas, worker availability, storage, and network limits must be measured; do not promise unlimited or 24/7 hosting until validated. Never run arbitrary user code inside the Next.js web service itself.
