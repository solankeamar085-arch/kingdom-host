# KINGDOM HOST — Worker Readiness & Acceptance Checklist

**Status: design and test specification only. No worker is connected and no customer code is executed.**

This document turns the existing worker contract into a verifiable engineering gate. It is not permission to launch a public runtime.

## Trust boundaries

- The Next.js app is the control plane only. It must never build or run customer repositories.
- Neon stores ownership, deployment reservations, job requests, and state history; it is not a runtime host.
- A future worker is a separate service on dedicated compute with private, authenticated control-plane access.
- Treat repository contents, package scripts, build output, process output, and user-provided environment values as hostile.
- The browser may request an action but never chooses shell commands, host paths, image names, resource limits, worker URLs, or credentials.

## Worker job envelope (version 1)

A server-created job may contain only:
- protocol version
- opaque job ID and deployment ID
- action from the fixed enum: prepare, start, stop, restart
- server-resolved owner/deployment reference
- approved runtime profile ID
- normalized public repository URL and pinned commit SHA (prepare/start only)
- idempotency key, attempt number, lease expiry, and creation timestamp

Do not put source archives, shell commands, secrets, arbitrary Docker options, or client-supplied limits in this envelope. The worker must load current deployment policy from the authenticated backend before acting.

## Authentication and replay protection

Before implementation, select and document one service-auth method (short-lived signed token or mutually authenticated transport). Store credentials only in worker/backend secret stores; never in the repo, browser bundle, logs, or database job payload.

- Authenticate every worker request and response.
- Bind authorization to worker identity, job ID, allowed action, and expiry.
- Use a short lease; reject expired jobs and stale state versions.
- Persist idempotency keys and return the same outcome for duplicate delivery.
- Reject unknown fields, unsupported protocol versions, invalid state transitions, and oversized messages.
- Rotate credentials and provide a server-side worker disable/revoke switch.

## Isolation requirements (must be measured, not merely configured)

- One disposable sandbox per deployment; non-root identity.
- No privileged container mode, host PID/network namespace, host mounts, runtime socket, or host credentials.
- Read-only base image; only bounded temporary project storage writable.
- Enforced CPU, RAM, disk, process count, build wall-time, runtime wall-time policy, and log quota.
- Default-deny network egress; explicitly block private address ranges and cloud metadata services; test DNS and IPv4/IPv6 paths.
- Separate build and runtime secret exposure. Inject secrets only at runtime and redact them from output.
- Stop must terminate the workload and descendants; cleanup must remove sandbox, temporary build artifacts, and expired state.
- Host monitoring and kill switch must remain available if a workload hangs or floods logs.

## Required test evidence before any member workload

1. Ownership isolation: account A cannot inspect/control account B's deployment or jobs.
2. Duplicate/replayed job, expired lease, stale state, and invalid transition tests.
3. Malicious build script and hostile repository test in disposable infrastructure.
4. CPU/RAM/disk/process/log/time quota enforcement tests.
5. Network egress and metadata/private-network block tests, including IPv6.
6. Stop/restart, crash recovery, worker disconnect, and orphan cleanup tests.
7. Secret redaction and no-secret-in-build-layer verification.
8. Real trusted-host metrics and logs compared against workload self-reported output.
9. Admin terminate, disable-worker, audit trail, backup/restore, and incident response drill.
10. Independent security review with documented findings and sign-off.

## Sandbox adapter implementation boundary

The current sandbox supervisor is an injected adapter interface only. No concrete OCI/container adapter is included in this repository. The worker must not call `docker`, `podman`, or shell commands directly from the control-plane web app. A real adapter needs a separately provisioned worker host, pinned rootless runtime, hardened image, per-job ephemeral sandbox, server-side policy enforcement, restricted network namespace, quotas, process-tree kill, and cleanup. Until a dedicated host is provisioned and adversarial tests pass, the adapter must remain unavailable and public jobs must fail closed.

## Release gate

- [ ] Dedicated worker compute provisioned; isolation controls are active.
- [ ] Worker/backend service authentication configured and rotated successfully.
- [ ] Resource profiles are fixed server-side and shown honestly in UI.
- [ ] Test suite above has evidence, not checkmarks based on assumptions.
- [ ] Monitoring, abuse reporting, admin shutdown, and cleanup are operational.
- [ ] Terms, privacy, and acceptable-use policy match the actual service.
- [ ] Invite-only trial approved before public beta.

Until every critical gate passes, keep deployment records and mock queue actions clearly labeled as non-executing. Do not advertise live hosting, guaranteed 24/7 uptime, live metrics, or functional process controls.
